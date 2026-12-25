
export const MATCH_WINDOW_MS = 120_000;
export const TRANSFER_WINDOW_MS = 300_000;
export const REFUND_WINDOW_MS = 90 * 86400000;

const KNOWN_DIRECTIONS = [
    "incoming",
    "outgoing"
];

const TRANSFER_KINDS = [
    "transfer",
    "withdrawal",
    "deposit",
    "topup"
];

function normalizeName(value) {
    return typeof value === "string"
        ? value.normalize("NFKC")
            .toLowerCase()
            .replace(/\s+/g, "")
            .trim()
        : "";
}

function transactionTime(event) {
    if (!event?.occurredAt) return null;

    const time = Date.parse(event.occurredAt);

    return Number.isFinite(time) ? time : null;
}

function timeDifference(a, b) {
    const first = transactionTime(a);
    const second = transactionTime(b);

    if (first === null || second === null) {
        return Infinity;
    }

    return Math.abs(first - second);
}

function validAmount(event) {
    return Number.isSafeInteger(event?.amount)
        && event.amount > 0
        && event.amount <= 999999999999;
}

function sameAmount(a, b) {
    return validAmount(a)
        && validAmount(b)
        && a.amount === b.amount
        && a.currency === b.currency;
}

function sameCounterparty(a, b) {
    const first = normalizeName(
        a.merchant || a.counterparty
    );

    const second = normalizeName(
        b.merchant || b.counterparty
    );

    return Boolean(
        first &&
        second &&
        first === second
    );
}

function accountKey(event) {
    if (!event?.source || !event?.accountId) {
        return null;
    }

    return `${event.source}:${event.accountId}`;
}

function resolveAccount(event, accountMap = {}) {
    const key = accountKey(event);

    if (!key) return null;

    if (Array.isArray(accountMap)) {
        return accountMap.find(account =>
            account.aliases?.some(alias =>
                alias.source === event.source &&
                alias.accountId === event.accountId
            )
        ) || null;
    }

    if (!Object.hasOwn(accountMap, key)) {
        return null;
    }

    const account = accountMap[key];

    if (!account) return null;

    if (typeof account === "string") {
        return {
            id: account,
            owned: false
        };
    }

    return account;
}

function sameAccount(a, b, accountMap) {
    const firstKey = accountKey(a);
    const secondKey = accountKey(b);

    if (!firstKey || !secondKey) return false;

    if (firstKey === secondKey) return true;

    const first = resolveAccount(a, accountMap);
    const second = resolveAccount(b, accountMap);

    return Boolean(
        first?.id &&
        second?.id &&
        first.id === second.id
    );
}

function distinctOwnedAccounts(a, b, accountMap) {
    const first = resolveAccount(a, accountMap);
    const second = resolveAccount(b, accountMap);

    return Boolean(
        first?.id &&
        second?.id &&
        first.owned === true &&
        second.owned === true &&
        first.id !== second.id
    );
}

function sameReference(a, b) {
    return Boolean(
        a.reference &&
        b.reference &&
        a.referenceNamespace &&
        a.referenceNamespace === b.referenceNamespace &&
        a.reference === b.reference
    );
}

function conflictingReferences(a, b) {
    return Boolean(
        a.reference &&
        b.reference &&
        a.referenceNamespace &&
        a.referenceNamespace === b.referenceNamespace &&
        a.reference !== b.reference
    );
}

function sameEventDetails(a, b) {
    const fields = [
        "source",
        "accountId",
        "amount",
        "currency",
        "direction",
        "kind",
        "occurredAt",
        "merchant",
        "counterparty",
        "fromAccount",
        "toAccount",
        "reference",
        "referenceNamespace"
    ];

    return fields.every(field =>
        (a[field] ?? null) ===
        (b[field] ?? null)
    );
}

function oppositeDirections(a, b) {
    return (
        KNOWN_DIRECTIONS.includes(a.direction) &&
        KNOWN_DIRECTIONS.includes(b.direction) &&
        a.direction !== b.direction
    );
}

function transferEvidence(a, b) {
    const outgoing =
        a.direction === "outgoing" ? a : b;

    const incoming =
        a.direction === "incoming" ? a : b;

    const destinationMatches = Boolean(
        outgoing.toAccount &&
        incoming.accountId &&
        outgoing.toAccount === incoming.accountId
    );

    const originMatches = Boolean(
        incoming.fromAccount &&
        outgoing.accountId &&
        incoming.fromAccount === outgoing.accountId
    );

    return (
        sameReference(a, b) ||
        (destinationMatches && originMatches)
    );
}

function compareRefund(a, b, accountMap) {
    const refund =
        a.kind === "refund" ? a : b;

    const original =
        a.kind === "refund" ? b : a;

    if (
        refund.direction !== "incoming" ||
        original.direction !== "outgoing" ||
        !["payment", "withdrawal"].includes(original.kind)
    ) {
        return null;
    }

    if (
        !validAmount(refund) ||
        !validAmount(original) ||
        refund.currency !== original.currency ||
        refund.amount > original.amount
    ) {
        return null;
    }

    const refundTime = transactionTime(refund);
    const originalTime = transactionTime(original);

    if (
        refundTime === null ||
        originalTime === null ||
        refundTime < originalTime ||
        refundTime - originalTime > REFUND_WINDOW_MS
    ) {
        return null;
    }

    const referenceMatches =
        sameReference(refund, original);

    const accountMatches =
        sameAccount(refund, original, accountMap);

    const merchantMatches =
        sameCounterparty(refund, original);

    if (
        !referenceMatches &&
        !(accountMatches && merchantMatches)
    ) {
        return null;
    }

    return {
        type: "possible_refund",
        reason: referenceMatches
            ? "Matching payment reference"
            : "Matching account and merchant",
        partial: refund.amount < original.amount,
        difference: refundTime - originalTime,
        requiresReview: true
    };
}

export function compareEvents(
    incoming,
    existing,
    accountMap = {}
) {
    if (!incoming || !existing) {
        return { type: "different" };
    }

    // Detect retries and conflicting event IDs.

    if (
        incoming.eventId &&
        incoming.eventId === existing.eventId
    ) {
        const consistent =
            sameEventDetails(incoming, existing);

        return {
            type: consistent
                ? "exact_duplicate"
                : "event_id_conflict",

            reason: consistent
                ? "Same event ID and transaction details"
                : "Same event ID with conflicting details"
        };
    }

    // Refunds may arrive days or weeks later.

    if (
        incoming.kind === "refund" ||
        existing.kind === "refund"
    ) {
        const refund = compareRefund(
            incoming,
            existing,
            accountMap
        );

        if (refund) return refund;
    }

    if (!sameAmount(incoming, existing)) {
        return { type: "different" };
    }

    const difference = timeDifference(
        incoming,
        existing
    );

    const merchantMatches =
        sameCounterparty(incoming, existing);

    const accountMatches =
        sameAccount(incoming, existing, accountMap);

    const referenceMatches =
        sameReference(incoming, existing);

    const differentSources =
        incoming.source !== existing.source;

    // Opposite directions are not duplicates.

    if (oppositeDirections(incoming, existing)) {
        if (difference > TRANSFER_WINDOW_MS) {
            return { type: "different" };
        }

        const ownedAccounts =
            distinctOwnedAccounts(
                incoming,
                existing,
                accountMap
            );

        const transferKinds =
            TRANSFER_KINDS.includes(incoming.kind) &&
            TRANSFER_KINDS.includes(existing.kind);

        const evidence =
            transferEvidence(incoming, existing);

        const topup =
            incoming.kind === "topup" ||
            existing.kind === "topup";

        if (ownedAccounts && transferKinds) {
            return {
                type: topup
                    ? "possible_topup"
                    : "possible_internal_transfer",

                reason: evidence
                    ? "Owned accounts and matching transfer evidence"
                    : "Matching amount between distinct owned accounts",

                strongEvidence: evidence,
                difference,
                requiresReview: true
            };
        }

        return {
            type: "possible_transfer_or_reversal",
            reason: "Matching amount with opposite directions",
            difference,
            requiresReview: true
        };
    }

    if (difference > MATCH_WINDOW_MS) {
        return { type: "different" };
    }

    if (
        !KNOWN_DIRECTIONS.includes(incoming.direction) ||
        !KNOWN_DIRECTIONS.includes(existing.direction)
    ) {
        return {
            type: "manual_review",
            reason: "Unknown transaction direction",
            difference
        };
    }

    if (conflictingReferences(incoming, existing)) {
        return {
            type: "different",
            reason: "Different transaction references"
        };
    }

    const compatibleKinds =
        incoming.kind === existing.kind ||
        (
            ["payment", "withdrawal"].includes(incoming.kind) &&
            ["payment", "withdrawal"].includes(existing.kind)
        );

    if (!compatibleKinds) {
        return {
            type: "manual_review",
            reason: "Different transaction types",
            difference
        };
    }

    if (
        differentSources &&
        accountMatches &&
        referenceMatches
    ) {
        return {
            type: "confirmed_duplicate",
            reason: "Matching account and transaction reference",
            difference
        };
    }

    if (
        differentSources &&
        accountMatches &&
        merchantMatches
    ) {
        return {
            type: "probable_duplicate",
            reason: "Matching account, merchant, amount and time",
            difference,
            requiresReview: true
        };
    }

    if (merchantMatches || referenceMatches) {
        return {
            type: "possible_duplicate",
            reason: "Matching transaction evidence",
            difference,
            requiresReview: true
        };
    }

    return {
        type: "manual_review",
        reason: "Matching amount and time only",
        difference
    };
}

export function suggestCategory(event) {
    if (
        !validAmount(event) ||
        event.status !== "parsed"
    ) {
        return null;
    }

    switch (event.kind) {
        case "deposit":
            return event.direction === "incoming"
                ? "Income"
                : null;

        case "payment":
        case "withdrawal":
            return event.direction === "outgoing"
                ? "Expenses"
                : null;

        case "travel":
            return event.direction === "outgoing"
                ? "Travel"
                : null;

        case "refund":
            return event.direction === "incoming"
                ? "Refund"
                : null;

        case "transfer":
        case "topup":
            return null;

        default:
            return null;
    }
}

export function reconcileEvent(
    incoming,
    existingEvents = [],
    accountMap = {}
) {
    const matches = [];

    for (const existing of existingEvents) {
        const result = compareEvents(
            incoming,
            existing,
            accountMap
        );

        if (result.type !== "different") {
            matches.push({
                eventId: existing.eventId,
                source: existing.source,
                ...result
            });
        }
    }

    const response = (
        action,
        category = null,
        selectedMatches = matches
    ) => ({
        action,
        category,
        event: incoming,
        matches: selectedMatches
    });

    if (
        matches.some(match =>
            match.type === "event_id_conflict"
        )
    ) {
        return response("review");
    }

    const exact = matches.filter(match =>
        match.type === "exact_duplicate"
    );

    if (exact.length === 1) {
        return response(
            "ignore_retry",
            null,
            exact
        );
    }

    if (exact.length > 1) {
        return response("review");
    }

    if (
        !validAmount(incoming) ||
        !incoming.eventId ||
        transactionTime(incoming) === null ||
        incoming.currency !== "KRW"
    ) {
        return response("review");
    }

    const transfers = matches.filter(match =>
        [
            "possible_internal_transfer",
            "possible_topup"
        ].includes(match.type)
    );

    if (
        transfers.length === 1 &&
        matches.length === 1
    ) {
        return response(
            "review_transfer",
            "Transfer",
            transfers
        );
    }

    const refunds = matches.filter(match =>
        match.type === "possible_refund"
    );

    if (
        refunds.length === 1 &&
        matches.length === 1
    ) {
        return response(
            "review_refund",
            incoming.kind === "refund"
                ? "Refund"
                : null,
            refunds
        );
    }

    if (
        incoming.status !== "parsed" ||
        !incoming.accountId ||
        !KNOWN_DIRECTIONS.includes(incoming.direction)
    ) {
        return response("review");
    }

    const confirmed = matches.filter(match =>
        match.type === "confirmed_duplicate"
    );

    if (
        confirmed.length === 1 &&
        matches.length === 1
    ) {
        return response(
            "link_duplicate",
            null,
            confirmed
        );
    }

    if (matches.length > 0) {
        return response("review");
    }

    const category = suggestCategory(incoming);

    if (!category) {
        return response("review");
    }

    return response(
        "new_transaction",
        category,
        []
    );
}
