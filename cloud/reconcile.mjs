
export const MATCH_WINDOW_MS = 120_000;

function normalizeName(value) {
  return typeof value === "string"
    ? value.normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "")
        .trim()
    : "";
}

function transactionTime(event) {
  if (!event.occurredAt) return null;

  const time = Date.parse(event.occurredAt);

  return Number.isFinite(time) ? time : null;
}

function timeDifference(a, b) {
  const first = transactionTime(a);
  const second = transactionTime(b);

  if (first === null || second === null)
    return Infinity;

  return Math.abs(first - second);
}

function validAmount(event) {
  return Number.isSafeInteger(event.amount)
    && event.amount > 0;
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

  return Boolean(first && second && first === second);
}

function accountKey(event) {
  if (!event.source || !event.accountId)
    return null;

  return `${event.source}:${event.accountId}`;
}

function sameAccount(a, b, accountMap) {
  const first = accountKey(a);
  const second = accountKey(b);

  if (!first || !second) return false;

  if (first === second) return true;

  return Object.hasOwn(accountMap, first)
    && Object.hasOwn(accountMap, second)
    && Boolean(accountMap[first])
    && accountMap[first] === accountMap[second];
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

export function compareEvents(
  incoming,
  existing,
  accountMap = {}
) {
  // Exact retry of a previously captured event.
  if (
    incoming.eventId &&
    incoming.eventId === existing.eventId
  ) {
    const consistent =
      incoming.source === existing.source &&
      incoming.amount === existing.amount &&
      incoming.currency === existing.currency &&
      incoming.kind === existing.kind &&
      incoming.direction === existing.direction &&
      incoming.occurredAt === existing.occurredAt &&
      incoming.accountId === existing.accountId &&
      incoming.counterparty === existing.counterparty;

    return {
      type: consistent
        ? "exact_duplicate"
        : "event_id_conflict",
      reason: consistent
        ? "Same event ID and transaction details"
        : "Same event ID with conflicting details"
    };
  }

  if (!sameAmount(incoming, existing)) {
    return { type: "different" };
  }

  const difference = timeDifference(
    incoming,
    existing
  );

  if (difference > MATCH_WINDOW_MS) {
    return { type: "different" };
  }

  const merchantMatches = sameCounterparty(
    incoming,
    existing
  );

  const accountMatches = sameAccount(
    incoming,
    existing,
    accountMap
  );

  const referenceMatches = sameReference(
    incoming,
    existing
  );

  const differentSources =
    incoming.source !== existing.source;

  const knownDirections = [
    "incoming",
    "outgoing"
  ];

  if (
    !knownDirections.includes(incoming.direction) ||
    !knownDirections.includes(existing.direction)
  ) {
    return {
      type: "manual_review",
      reason: "Unknown transaction direction"
    };
  }

  // Opposite directions are never duplicates.
  if (incoming.direction !== existing.direction) {
    const refundPair =
      incoming.kind === "refund" ||
      existing.kind === "refund";

    if (refundPair &&
        (merchantMatches || referenceMatches)) {
      return {
        type: "possible_refund",
        reason: "Possible payment reversal",
        difference
      };
    }

    return {
      type: "possible_transfer_or_reversal",
      reason: "Matching amount with opposite directions",
      difference
    };
  }

  // Keep refunds and original transactions separate.
  if (
    incoming.kind === "refund" ||
    existing.kind === "refund"
  ) {
    return {
      type: "manual_review",
      reason: "Refund requires reconciliation"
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
      reason: "Different transaction types"
    };
  }

  // Strong evidence of the same financial event.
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

  // Strong candidate, but not safe to discard automatically.
  if (
    differentSources &&
    accountMatches &&
    merchantMatches
  ) {
    return {
      type: "probable_duplicate",
      reason: "Matching account, merchant, amount and time",
      difference
    };
  }

  if (merchantMatches || referenceMatches) {
    return {
      type: "possible_duplicate",
      reason: "Matching transaction evidence",
      difference
    };
  }

  // Amount and time alone cannot prove duplication.
  return {
    type: "manual_review",
    reason: "Matching amount and time only",
    difference
  };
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

  const conflicts = matches.filter(
    match => match.type === "event_id_conflict"
  );

  if (conflicts.length) {
    return {
      action: "review",
      event: incoming,
      matches
    };
  }

  const exact = matches.filter(
    match => match.type === "exact_duplicate"
  );

  if (exact.length === 1) {
    return {
      action: "ignore_retry",
      event: incoming,
      matches: exact
    };
  }

  if (
    incoming.status !== "parsed" ||
    !validAmount(incoming) ||
    !incoming.eventId ||
    !incoming.accountId ||
    transactionTime(incoming) === null
  ) {
    return {
      action: "review",
      event: incoming,
      matches
    };
  }

  const confirmed = matches.filter(
    match => match.type === "confirmed_duplicate"
  );

  if (confirmed.length === 1 && matches.length === 1) {
    return {
      action: "link_duplicate",
      event: incoming,
      matches: confirmed
    };
  }

  if (matches.length > 0) {
    return {
      action: "review",
      event: incoming,
      matches
    };
  }

  return {
    action: "new_transaction",
    event: incoming,
    matches: []
  };
}
