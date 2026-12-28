
const inboxField = id => document.getElementById(id);
const phoneDialog = inboxField("phoneInbox");
const statusLine = inboxField("inboxStatus");
const reviewForm = inboxField("reviewInbox");
const inboxButton = inboxField("inboxButton");

let inboxKey = "";
let capture = null;
let inboxBusy = false;

const INBOX_VERSION = 3;
const DUPLICATE_WINDOW_MS = 120000;

// ==================================================
// INBOX CONNECTION
// ==================================================

function startInbox() {
    const saved = activeProfile?.inbox;

    if (!saved?.token) return;

    inboxKey = saved.token;

    inboxField("connectInbox").hidden = true;
    inboxField("inboxOptions").hidden = false;

    return pollInbox();
}

function pollInbox() {
    if (
        !inboxKey ||
        !getSession() ||
        document.hidden ||
        currentCurrency !== "₩" ||
        phoneDialog.open ||
        inboxField("dashboardPage").style.display === "none"
    ) return;

    return runInbox(loadCapture);
}

setInterval(pollInbox, 30000);

phoneDialog.addEventListener("close", pollInbox);

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        setTimeout(pollInbox, 100);
    }
});

inboxField("disconnectInbox").onclick = () =>
    runInbox(async () => {
        const previous = activeProfile.inbox;

        delete activeProfile.inbox;

        if (await save() === false) {
            activeProfile.inbox = previous;
            return;
        }

        inboxKey = "";
        capture = null;

        if (typeof showRent === "function") {
            showRent(null);
        }

        inboxField("rentRule").textContent = "";
        inboxField("inboxOptions").hidden = true;
        reviewForm.hidden = true;
        inboxField("connectInbox").hidden = false;

        inboxButton.textContent = "iPhone Inbox";
        statusLine.textContent =
            "Disconnected on this device.";
    });

function openInbox() {
    if (!getSession()) return;

    if (currentCurrency !== "₩") {
        return showToast(
            "Use a KRW profile for this inbox.",
            "error"
        );
    }

    phoneDialog.showModal();

    if (inboxKey) {
        runInbox(loadCapture);
    }
}

// ==================================================
// SERVER COMMUNICATION
// ==================================================

async function inboxRequest(action, id) {
    const response = await fetch("inbox.php", {
        method: "POST",
        redirect: "error",
        cache: "no-store",

        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + inboxKey
        },

        body: JSON.stringify({
            action,
            id,
            version: INBOX_VERSION
        })
    });

    if (!response.ok) {
        throw Object.assign(new Error(), {
            status: response.status
        });
    }

    return response.json();
}

async function runInbox(work) {
    if (inboxBusy) return;

    inboxBusy = true;

    phoneDialog
        .querySelectorAll("button,input[type=checkbox]")
        .forEach(btn => btn.disabled = true);

    try {
        await work();

    } catch (error) {
        if ([401, 403, 422].includes(error.status)) {
            statusLine.textContent =
                "Read token rejected. Use the dashboard read token.";

        } else if (error.status) {
            statusLine.textContent =
                "Inbox unavailable (HTTP " +
                error.status +
                "). Try again later.";

        } else {
            statusLine.textContent =
                "Could not finish syncing. Reopen the inbox.";
        }

        inboxButton.textContent =
            "iPhone Inbox · Retry";

        if (
            [401, 403, 422].includes(error.status) ||
            !inboxField("connectInbox").hidden
        ) {
            reviewForm.hidden = true;
            inboxField("inboxOptions").hidden = true;
            inboxField("connectInbox").hidden = false;
            inboxKey = "";
        }

    } finally {
        inboxBusy = false;

        phoneDialog
            .querySelectorAll("button,input[type=checkbox]")
            .forEach(btn => btn.disabled = false);
    }
}

// ==================================================
// TRANSACTION HELPERS
// ==================================================

function inboxValidAmount(amount) {
    return (
        Number.isSafeInteger(amount) &&
        amount > 0 &&
        amount <= 999999999999
    );
}

function inboxNormalizeName(value) {
    return String(value || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "")
        .trim();
}

function inboxEventTime(item) {
    if (!item?.occurredAt) return null;

    const time = Date.parse(item.occurredAt);

    return Number.isFinite(time) ? time : null;
}

function inboxMaskedEvent(event) {
    const safe = {...event};
    for (const key of ["accountId","fromAccount","toAccount"]) {
        if (!event[key]) continue;
        safe[key] = maskedIdentifier(event[key]);
        if (!safe[key]) {
            safe.status = "review";
            safe.reviewReasons = [...(safe.reviewReasons || []),"invalid_account_mask"];
        }
    }
    return safe;
}

function inboxSameEvent(first, second) {
    if (
        first?.schemaVersion !== 2 ||
        second?.schemaVersion !== 2 ||
        !first.eventId ||
        first.eventId !== second.eventId
    ) {
        return false;
    }

    const fields = [
        "source",
        "accountId",
        "amount",
        "currency",
        "direction",
        "kind",
        "occurredAt",
        "counterparty",
        "merchant",
        "fromAccount",
        "toAccount",
        "reference",
        "referenceNamespace"
    ];

    first = inboxMaskedEvent(first);
    second = inboxMaskedEvent(second);
    return fields.every(
        field =>
            (first[field] ?? null) ===
            (second[field] ?? null)
    );
}

function inboxReconciliation(item) {
    if (
        item.schemaVersion !== 2 ||
        !window.BPReconciliation
    ) {
        return null;
    }

    const state = getReconciliation();
    const evidence = new Map();

    for (const row of data) {
        if (row.metadata?.eventId) {
            evidence.set(row.metadata.eventId, {
                metadata: row.metadata,
                row
            });
        }
    }

    for (const entry of state.events) {
        if (entry.decision === "rejected") continue;

        const row = data.find(
            row => row.id === entry.transactionId
        );

        if (!row || !entry.metadata?.eventId) continue;

        evidence.set(entry.metadata.eventId, {
            metadata: entry.metadata,
            row
        });
    }

    // Compare old masked forms without rewriting historical transactions.
    const accounts = state.accounts.map(account => ({
        ...account,
        aliases:account.aliases.map(alias => ({
            ...alias, accountId:maskedIdentifier(alias.accountId)
        })).filter(alias => alias.accountId)
    }));
    const result = window.BPReconciliation.reconcileEvent(
        inboxMaskedEvent(item),
        Array.from(evidence.values()).map(
            entry => inboxMaskedEvent(entry.metadata)
        ),
        accounts
    );

    const matches = result.matches
        .map(match => ({
            ...match,
            row: evidence.get(match.eventId)?.row
        }))
        .filter(match => match.row);

    return {
        ...result,
        matches
    };
}

// Treat a second channel as corroboration only. Never discard it without
// a verified reference. Wallet summaries can lack the transaction time.
function inboxCompanion(bank, other) {
    if (!bank || !other ||
        !["SOL Global","Shinhan"].includes(bank.source) ||
        bank.kind !== "withdrawal" || bank.direction !== "outgoing" ||
        !["Wallet","Hyundai Card","Shinhan Card"].includes(other.source) ||
        other.kind !== "payment" || other.direction !== "outgoing" ||
        bank.amount !== other.amount || bank.currency !== other.currency) return false;
    const time = inboxEventTime(bank);
    const second = inboxEventTime(other) ?? (other.source==="Wallet" ? Date.parse(other.receivedAt) : NaN);
    if (time === null || !Number.isFinite(second) || Math.abs(time-second)>120000) return false;
    const key = event => (event.merchant || event.counterparty || "").normalize("NFKC")
        .split(",")[0].replace(/\s/g,"").replace(/^씨유CU/i,"CU").replace(/점$/,"").toLowerCase();
    const name=key(bank);
    return name.length>=3 && name===key(other);
}

function inboxDuplicateCandidates(item) {
    if (!inboxValidAmount(item.amount)) {
        return [];
    }

    const result = inboxReconciliation(item);

    if (result) {
        const rows = new Map();

        for (const match of result.matches) {
            rows.set(match.row.id, match.row);
        }

        for (const row of data) {
            if (
                (!row.metadata ||
                    (item.source === "Wallet" && inboxCompanion(row.metadata, item)) ||
                    (row.metadata.source === "Wallet" && inboxCompanion(item, row.metadata))) &&
                row.id !== item.id &&
                row.amount === item.amount &&
                row.date === item.date
            ) {
                rows.set(row.id, row);
            }
        }

        return Array.from(rows.values());
    }

    return data.filter(row =>
        row.id !== item.id &&
        row.amount === item.amount &&
        row.date === item.date
    );
}

function inboxDescribeMatch(item, row) {
    const result = inboxReconciliation(item);

    const matches = result?.matches.filter(
        match => match.row.id === row.id
    ) || [];

    if (matches.length) {
        return [...new Set(
            matches.map(match => match.reason)
        )].join("; ");
    }

    return "Matching amount and date. Manual review required.";
}

function inboxReconciliationHint(item) {
    const result = inboxReconciliation(item);

    if (!result) return;

    const descriptions = {
        review_transfer:
            "Possible own-account transfer. Confirm both accounts.",

        review_refund:
            "Possible refund. Verify the original purchase.",

        link_duplicate:
            "Strong duplicate evidence. Confirm before linking.",

        ignore_retry:
            "Previously processed notification.",

        review:
            "Manual reconciliation required.",

        new_transaction:
            "No matching recorded notification."
    };

    statusLine.textContent +=
        " | " +
        (
            descriptions[result.action] ||
            "Review transaction."
        );

    if (result.category) {
        const selector = inboxField("inboxCategory");

        const available = Array.from(
            selector.options
        ).some(option =>
            option.value === result.category
        );

        if (available) {
            selector.value = result.category;
        }
    }
}

function inboxFormatTime(value) {
    if (!value) return "Unknown";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "Unknown";
    }

    return date.toLocaleString("en-GB", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }) + " KST";
}

// ==================================================
// TRANSACTION REVIEW
// ==================================================

function inboxShowDetails(item) {
    if (item.schemaVersion !== 2) return;

    const details = [
        "Direction: " + item.direction,
        "Type: " + item.kind,
        "Counterparty: " +
            (item.counterparty || "Unknown"),
        "Account: " +
            (maskedIdentifier(item.accountId) || "Unknown"),
        "From: " +
            (item.fromAccount || "Unknown"),
        "To: " +
            (item.toAccount || "Unknown"),
        "Time: " +
            inboxFormatTime(item.occurredAt)
    ];

    if (item.reviewReasons?.length) {
        details.push(
            "Review required: " +
            item.reviewReasons.join(", ")
        );
    }

    statusLine.textContent +=
        " | " + details.join(" | ");
}

function inboxAutomaticCategory(item) {
    if (
        item.schemaVersion !== 2 ||
        item.encrypted !== true ||
        item.status !== "parsed" ||
        item.currency !== "KRW" ||
        !inboxValidAmount(item.amount) ||
        !item.accountId ||
        !item.eventId ||
        !item.date ||
        inboxEventTime(item) === null ||
        item.rentCandidate ||
        item.reviewReasons?.length
    ) {
        return null;
    }

    if (item.kind === "withdrawal" && item.direction === "outgoing") {
        if (item.source === "KB" && item.merchant === "KT") return "Bills";
        if (["SOL Global","Shinhan"].includes(item.source)) {
            if (/^(?:씨유CU|CU(?:편의점|점|$))/i.test(item.merchant || "")) return "Expenses";
            // Taxi preauthorizations can reverse almost immediately.
            if (/^카카오_택시_/.test(item.merchant || "") &&
                Date.now()-inboxEventTime(item)>=300000) return "Travel";
        }
    }
    if (item.kind === "deposit" && item.direction === "incoming" &&
        ["KB","SOL Global","Shinhan"].includes(item.source) &&
        /^(급여|월급|salary|payroll)$/i.test(item.counterparty || "")) return "Income";

    if (!(item.merchant || item.counterparty)) {
        return null;
    }

    if (
        item.kind === "payment" &&
        item.direction === "outgoing"
    ) {
        return "Expenses";
    }

    if (
        item.kind === "travel" &&
        item.direction === "outgoing"
    ) {
        return "Travel";
    }

    return null;
}

function inboxCanAutoRecord(item, pending = []) {
    if (!inboxAutomaticCategory(item)) {
        return false;
    }

    if (
        inboxJournalMatch(item) ||
        inboxJournalConflict(item)
    ) {
        return false;
    }

    if (data.some(row => row.id === item.id)) {
        return false;
    }

    const result = inboxReconciliation(item);

    if (
        !result ||
        result.action !== "new_transaction" ||
        result.matches.length
    ) {
        return false;
    }

    if (inboxDuplicateCandidates(item).length) {
        return false;
    }

    const overlapping = pending.some(other => {
        if (other === item) return false;

        if (
            other.eventId &&
            other.eventId === item.eventId
        ) {
            return true;
        }

        if (other.amount !== item.amount) {
            return false;
        }

        if (other.encrypted && inboxCompanion(item, other)) return false;
        const first = inboxEventTime(item);
        const second = inboxEventTime(other);

        if (first === null || second === null) {
            return other.date === item.date;
        }

        return Math.abs(first - second) <= 300000;
    });

    return !overlapping;
}

async function inboxAutoLinkDuplicate(item, profile) {
    if (
        activeProfile !== profile ||
        !getSession() ||
        currentCurrency !== "₩" ||
        item.schemaVersion !== 2 ||
        item.encrypted !== true ||
        item.status !== "parsed" ||
        item.reviewReasons?.length ||
        !inboxValidAmount(item.amount) ||
        inboxJournalMatch(item) ||
        typeof cloudJournalSaved !== "function"
    ) {
        return false;
    }

    const result = inboxReconciliation(item);

    if (
        !result ||
        result.action !== "link_duplicate" ||
        result.matches.length !== 1
    ) {
        return false;
    }

    const match = result.matches[0];
    const row = match.row;

    if (
        match.type !== "confirmed_duplicate" ||
        !row ||
        row.amount !== item.amount ||
        row.metadata?.direction !== item.direction ||
        row.metadata?.currency !== item.currency ||
        !item.reference ||
        !item.referenceNamespace ||
        !data.some(entry => entry.id === row.id)
    ) {
        return false;
    }

    const previousReconciliation = JSON.parse(
        JSON.stringify(getReconciliation())
    );

    try {
        recordJournalEvent(
            item,
            "duplicate",
            row.id,
            "Automatically linked using confirmed transaction evidence."
        );

        if (await save() === false) {
            throw Error("Duplicate journal save failed");
        }

    } catch {
        if (activeProfile === profile) {
            profile.reconciliation = previousReconciliation;
        }

        return false;
    }

    if (
        activeProfile !== profile ||
        !getSession()
    ) {
        return false;
    }

    if (!(await inboxDecisionSaved(item))) {
        return false;
    }

    if (
        activeProfile !== profile ||
        !getSession() ||
        currentCurrency !== "₩"
    ) {
        return false;
    }

    await inboxRequest("ack", item.id);

    return true;
}

async function inboxAutoRecord(item, pending, profile) {
    if (
        activeProfile !== profile ||
        !getSession() ||
        currentCurrency !== "₩" ||
        !inboxCanAutoRecord(item, pending) ||
        typeof cloudJournalSaved !== "function"
    ) {
        return false;
    }

    const previousData = [...data];

    const previousReconciliation = JSON.parse(
        JSON.stringify(getReconciliation())
    );

    try {
        const row = validateTransaction({
            id: item.id,
            source: item.source,
            name: item.merchant || item.counterparty,
            amount: item.amount,
            date: item.date,
            category: inboxAutomaticCategory(item),
            subcategory: item.kind !== "withdrawal" ? undefined :
                item.merchant === "KT" ? "Phone" :
                /^카카오_택시_/.test(item.merchant || "") ? "Taxi" : "Groceries",
            metadata: item
        });

        data.push(row);

        recordJournalEvent(
            item,
            "recorded",
            row.id,
            "Automatically recorded from verified notification."
        );

        if (await save() === false) {
            throw Error("Automatic transaction save failed");
        }

    } catch (error) {
        if (activeProfile === profile) {
            data = previousData;
            profile.reconciliation = previousReconciliation;
        }

        return false;
    }

    if (
        activeProfile !== profile ||
        !getSession()
    ) {
        return false;
    }

    render();

    if (!(await inboxDecisionSaved(item))) {
        return false;
    }

    if (
        activeProfile !== profile ||
        !getSession() ||
        currentCurrency !== "₩"
    ) {
        return false;
    }

    await inboxRequest("ack", item.id);

    return true;
}

async function loadCapture() {
    reviewForm.hidden = true;
    capture = null;

    statusLine.textContent = "Checking inbox…";

    const profile = activeProfile;

    const {
        items,
        rentRule,
        required
    } = await inboxRequest("list");

    if (!Array.isArray(items)) {
        throw Error("Invalid inbox response");
    }

    if (
        !getSession() ||
        currentCurrency !== "₩" ||
        activeProfile !== profile
    ) return;

    inboxField("connectInbox").hidden = true;
    inboxField("inboxOptions").hidden = false;

    if (typeof showRent === "function") {
        showRent(rentRule);
    }

    const rentLabel = inboxField("rentRule");

    rentLabel.hidden = !rentRule;

    rentLabel.textContent = rentRule
        ? `Rent · ${rentRule.bank} · ₩${
            rentRule.amount.toLocaleString("en-US")
        } · Due on day ${rentRule.day} (±${
            rentRule.window
        } days). Confirm transfers before recording.`
        : "";

    const pending = [];

    let locked = 0;
    let verified = false;

    for (let item of items) {
        if (item.sealed) {
            try {
                item = unsealAlert(
                    item,
                    activeProfile.receiver,
                    rentRule
                );

                verified = true;

            } catch {
                locked++;
                continue;
            }
        }

        if (
            !getSession() ||
            currentCurrency !== "₩" ||
            activeProfile !== profile
        ) return;

        if (item.schemaVersion === 2) {
            item = inboxMaskedEvent(item);
            if (accountMaskOwners(item.source,item.accountId,getReconciliation().accounts).length > 1) {
                item.status = "review";
                item.reviewReasons = [...(item.reviewReasons || []),"ambiguous_account"];
            }
            const journal = inboxJournalMatch(item);

            if (journal) {
                if (inboxJournalConflict(item)) {
                    pending.push(item);
                    continue;
                }

                if (await inboxDecisionSaved(item)) {
                    if (activeProfile !== profile) return;

                    await inboxRequest("ack", item.id);
                } else {
                    pending.push(item);
                }

                continue;
            }
        }

        const existing = data.find(
            row => row.id === item.id
        );

        const repeated = data.find(
            row => inboxSameEvent(
                item,
                row.metadata
            )
        );

        if (existing || repeated) {
            if (item.schemaVersion === 2) {
                pending.push(item);
                continue;
            }

            const synced =
                typeof cloudSaved === "function" &&
                await cloudSaved();

            if (
                synced &&
                activeProfile === profile &&
                getSession() &&
                currentCurrency === "₩"
            ) {
                await inboxRequest("ack", item.id);
            } else {
                pending.push(item);
            }

            continue;
        }

        pending.push(item);
    }

    if (
        typeof setupEncryption === "function" &&
        typeof required === "boolean"
    ) {
        setupEncryption(
            required,
            verified,
            locked
        );
    }

    let automaticallyRecorded = 0;

    for (const item of [...pending]) {
        if (
            activeProfile !== profile ||
            !getSession() ||
            currentCurrency !== "₩"
        ) {
            return;
        }

        if (
            await inboxAutoLinkDuplicate(item, profile) ||
            await inboxAutoRecord(item, pending, profile)
        ) {
            const index = pending.indexOf(item);

            if (index >= 0) {
                pending.splice(index, 1);
            }

            automaticallyRecorded++;
        }
    }

    if (automaticallyRecorded > 0) {
        showToast(
            automaticallyRecorded +
            " notification(s) automatically processed."
        );
    }

    inboxButton.textContent = pending.length
        ? "iPhone Inbox · Review " + pending.length
        : locked
            ? "iPhone Inbox · Retry"
            : "iPhone Inbox · Synced";

    capture = pending[0];

    if (!capture) {
        statusLine.textContent = locked
            ? "Encrypted alerts unavailable. Open the original receiving profile."
            : "Inbox empty. Reopen to refresh.";

        return;
    }

    const {
        source,
        merchant,
        counterparty,
        amount,
        date,
        category
    } = capture;

    const candidates =
        inboxDuplicateCandidates(capture);

    const overlap = pending.slice(1).find(row => {
        if (
            !inboxValidAmount(amount) ||
            row.amount !== amount
        ) {
            return false;
        }

        const firstTime = inboxEventTime(capture);
        const secondTime = inboxEventTime(row);

        if (
            firstTime !== null &&
            secondTime !== null
        ) {
            return Math.abs(
                firstTime - secondTime
            ) <= DUPLICATE_WINDOW_MS;
        }

        return row.date === date;
    });

    const hints = {
        deposit:
            "Deposit. Check whether this is income or an own-account transfer.",

        withdrawal:
            "Withdrawal. Check whether this is spending or a transfer.",

        payment:
            "Payment. Confirm merchant and amount.",

        refund:
            "Refund. Check the original payment.",

        transfer:
            "Transfer. Confirm the originating and destination accounts.",

        topup:
            "Top-up. Check whether this is an own-account transfer.",

        travel:
            "Travel. Confirm the actual fare.",

        review:
            "Review the transaction before saving.",

        unknown:
            "Unknown transaction type. Manual review required."
    };

    statusLine.textContent =
        source + " · " +
        (hints[capture.kind] ||
            "Check the amount and category.");

    inboxField("inboxName").value =
        merchant ||
        counterparty ||
        source ||
        "";

    inboxField("inboxAmount").value =
        inboxValidAmount(amount)
            ? amount
            : "";

    inboxField("inboxDate").value =
        date || "";

    inboxField("inboxCategory").value =
        category || "Expenses";

    if (capture.rentCandidate) {
        const recorded = data.some(row =>
            row.category === "Bills" &&
            row.date.slice(0, 7) === date.slice(0, 7) &&
            (row.subcategory === "Rent" || /\brent\b|월세|방세/i.test(row.name))
        );

        if (recorded || candidates.length) {
            statusLine.textContent +=
                " Possible duplicate rent payment.";

        } else {
            inboxField("inboxName").value = "Rent";
            inboxField("inboxCategory").value = "Bills";

            statusLine.textContent +=
                " Possible rent. Confirm the recipient is your landlord.";
        }
    }

    if (candidates.length) {
        statusLine.textContent +=
            " | Related transactions: " +
            candidates.length;

        for (const row of candidates.slice(0, 3)) {
            statusLine.textContent +=
                " | " +
                row.name +
                " ₩" +
                row.amount.toLocaleString("en-US") +
                " (" +
                inboxDescribeMatch(capture, row) +
                ")";
        }
    }

    if (overlap) {
        statusLine.textContent +=
            " | Another pending alert from " +
            overlap.source +
            " has a matching amount and time or date.";
    }

    if (!inboxValidAmount(amount)) {
        statusLine.textContent +=
            " | Original amount missing or invalid. Check the bank statement.";
    }

    inboxReconciliationHint(capture);
    if (overlap && capture.direction !== overlap.direction &&
        [capture.direction,overlap.direction].every(d=>["incoming","outgoing"].includes(d))) {
        const taxi = capture.accountId && capture.accountId===overlap.accountId &&
            capture.source===overlap.source && /^카카오_택시_/.test(capture.counterparty || "") &&
            capture.counterparty===overlap.counterparty;
        statusLine.textContent += taxi ? " Possible taxi reversal. Verify both entries before recording." :
            " Possible transfer. Verify both accounts before recording.";
    }
    inboxShowDetails(capture);

    if (typeof required === "boolean") {
        statusLine.textContent =
            (
                capture.encrypted
                    ? "End-to-end encrypted · "
                    : "Legacy alert · "
            ) + statusLine.textContent;
    }

    reviewForm.hidden = false;
}

// ==================================================
// CONNECT READ TOKEN
// ==================================================

inboxField("connectInbox").onsubmit = event => {
    event.preventDefault();

    inboxKey = inboxField("inboxToken")
        .value
        .trim()
        .replace(/^Bearer\s+/i, "")
        .replace(/\s/g, "")
        .toLowerCase();

    inboxField("inboxToken").value = "";

    if (!/^[a-f0-9]{64}$/.test(inboxKey)) {
        inboxKey = "";

        statusLine.textContent =
            "Paste the full 64-character read token.";

        return;
    }

    return runInbox(async () => {
        await loadCapture();

        if (
            !activeProfile ||
            inboxField("connectInbox").hidden !== true
        ) return;

        activeProfile.inbox =
            inboxField("rememberInbox").checked
                ? { token: inboxKey }
                : undefined;

        if (await save() === false) {
            statusLine.textContent =
                "Connected for this session. Could not save the connection.";
        }
    });
};

// ==================================================
// SAVE TRANSACTION
// ==================================================

function inboxJournalMatch(item) {
    if (item.schemaVersion !== 2) return null;

    return findJournalEvent(item.eventId);
}

function inboxJournalConflict(item) {
    const entry = inboxJournalMatch(item);

    return Boolean(
        entry &&
        !inboxSameEvent(item, entry.metadata)
    );
}

function inboxMatchingAccount(item, row) {
    if (!row.metadata) return false;

    return sameMappedAccount(
        item,
        row.metadata
    );
}

function inboxLinkCandidates(item) {
    const result = inboxReconciliation(item);

    if (!result) {
        return inboxDuplicateCandidates(item).filter(
            row => !row.metadata
        );
    }

    const allowedTypes = [
        "exact_duplicate",
        "confirmed_duplicate",
        "probable_duplicate",
        "possible_duplicate"
    ];

    const candidates = new Map();

    for (const match of result.matches) {
        if (!allowedTypes.includes(match.type)) {
            continue;
        }

        if (match.row.amount !== item.amount) {
            continue;
        }

        if (
            match.row.metadata?.direction &&
            match.row.metadata.direction !== item.direction
        ) {
            continue;
        }

        candidates.set(match.row.id, match.row);
    }

    // A Wallet summary may have no bank timestamp or reference.
    // Offer a link for review without silently acknowledging the alert.
    for (const row of inboxDuplicateCandidates(item)) {
        if (inboxCompanion(row.metadata,item) || inboxCompanion(item,row.metadata)) {
            candidates.set(row.id,row);
        }
    }
    return Array.from(candidates.values());
}

function inboxChooseDuplicate(item) {
    const candidates = inboxLinkCandidates(item);

    if (!candidates.length) {
        return { action: "new" };
    }

    const options = candidates.map((row, index) => {
        const account = inboxMatchingAccount(item, row)
            ? "Mapped account matches"
            : "Account not confirmed";

        return (
            (index + 1) + ". " +
            row.name + " | KRW " +
            row.amount.toLocaleString("en-US") +
            " | " + row.date +
            " | " + account
        );
    });

    const answer = prompt(
        "Possible duplicate notifications:\n\n" +
        options.join("\n") +
        "\n\nEnter a transaction number to link." +
        "\nEnter 0 to record a separate transaction." +
        "\nCancel to leave the notification pending."
    );

    if (answer === null) {
        return { action: "cancel" };
    }

    if (answer.trim() === "0") {
        return { action: "new" };
    }

    if (!/^[1-9]\d*$/.test(answer.trim())) {
        return { action: "cancel" };
    }

    const index = Number(answer) - 1;

    if (!candidates[index]) {
        return { action: "cancel" };
    }

    return {
        action: "duplicate",
        row: candidates[index]
    };
}

async function inboxDecisionSaved(item) {
    if (item.schemaVersion === 2) {
        if (typeof cloudJournalSaved !== "function") {
            return false;
        }

        return await cloudJournalSaved(item.eventId);
    }

    if (typeof cloudSaved === "function") {
        return await cloudSaved();
    }

    return false;
}

function inboxTransferAlreadySettled(row) {
    const entries = journalEventsForTransaction(row.id);

    const evidence = [
        row.metadata,
        ...entries.map(entry => entry.metadata)
    ].filter(Boolean);

    const incoming = evidence.some(
        event => event.direction === "incoming"
    );

    const outgoing = evidence.some(
        event => event.direction === "outgoing"
    );

    return incoming && outgoing;
}

function inboxChooseSettlement(item) {
    const result = inboxReconciliation(item);

    const conflict = result?.matches.some(
        match => match.type === "event_id_conflict"
    );

    if (conflict) {
        statusLine.textContent =
            "Conflicting event ID. Notification retained.";

        return { action: "cancel" };
    }

    const duplicates = inboxLinkCandidates(item);

    if (duplicates.length) {
        const choice = inboxChooseDuplicate(item);

        if (choice.action !== "new") {
            return choice;
        }
    }

    return (
        inboxChooseRefund(item) ||
        inboxChooseTransfer(item) ||
        { action: "new" }
    );
}

function inboxChooseTransfer(item) {
    const result = inboxReconciliation(item);

    if (!result) return null;

    const candidates = new Map();

    for (const match of result.matches) {
        if (![
            "possible_internal_transfer",
            "possible_topup"
        ].includes(match.type)) {
            continue;
        }

        if (match.row.amount !== item.amount) {
            continue;
        }

        if (inboxTransferAlreadySettled(match.row)) {
            continue;
        }

        candidates.set(match.row.id, match.row);
    }

    const rows = Array.from(candidates.values());

    if (!rows.length) return null;

    const options = rows.map((row, index) =>
        (index + 1) + ". " +
        row.name + " | KRW " +
        row.amount.toLocaleString("en-US") +
        " | " + row.date +
        " | " + row.source
    );

    const answer = prompt(
        "Possible internal transfer:\n\n" +
        options.join("\n") +
        "\n\nEnter a transaction number to link." +
        "\nEnter 0 to review as a separate transaction." +
        "\nCancel to leave pending."
    );

    if (answer === null) {
        return { action: "cancel" };
    }

    if (answer.trim() === "0") {
        return null;
    }

    if (!/^[1-9]\d*$/.test(answer.trim())) {
        return { action: "cancel" };
    }

    const row = rows[Number(answer) - 1];

    if (!row) {
        return { action: "cancel" };
    }

    if (!confirm(
        "Confirm that both accounts belong to you " +
        "and this is the same internal transfer.\n\n" +
        "The original transaction will be excluded " +
        "from income and expenses."
    )) {
        return { action: "cancel" };
    }

    return {
        action: "transfer",
        row
    };
}

function inboxRefundedAmount(transactionId) {
    const state = getReconciliation();

    return state.events
        .filter(entry =>
            entry.decision === "refund" &&
            entry.note === "Refund of " + transactionId
        )
        .reduce((total, entry) => {
            const row = data.find(
                row => row.id === entry.transactionId
            );

            return total + (row?.amount || 0);
        }, 0);
}

function inboxChooseRefund(item) {
    if (
        item.kind !== "refund" ||
        item.direction !== "incoming"
    ) {
        return null;
    }

    const result = inboxReconciliation(item);

    if (!result) return null;

    const candidates = new Map();

    for (const match of result.matches) {
        if (match.type !== "possible_refund") {
            continue;
        }

        const row = match.row;

        if (!["Expenses", "Bills", "Travel"].includes(
            row.category
        )) {
            continue;
        }

        const refunded = inboxRefundedAmount(row.id);
        const remaining = row.amount - refunded;

        if (remaining >= item.amount) {
            candidates.set(row.id, {
                row,
                remaining
            });
        }
    }

    const options = Array.from(candidates.values());

    if (!options.length) {
        statusLine.textContent =
            "No eligible original purchase found. " +
            "Verify the refund manually.";

        return { action: "cancel" };
    }

    const descriptions = options.map((entry, index) =>
        (index + 1) + ". " +
        entry.row.name +
        " | Original: KRW " +
        entry.row.amount.toLocaleString("en-US") +
        " | Refundable: KRW " +
        entry.remaining.toLocaleString("en-US") +
        " | " + entry.row.date
    );

    const answer = prompt(
        "Select the original purchase:\n\n" +
        descriptions.join("\n") +
        "\n\nEnter the purchase number." +
        "\nCancel to leave the refund pending."
    );

    if (
        answer === null ||
        !/^[1-9]\d*$/.test(answer.trim())
    ) {
        return { action: "cancel" };
    }

    const selected = options[Number(answer) - 1];

    if (!selected) {
        return { action: "cancel" };
    }

    if (!confirm(
        "Record a refund of KRW " +
        item.amount.toLocaleString("en-US") +
        " against " + selected.row.name + "?"
    )) {
        return { action: "cancel" };
    }

    return {
        action: "refund",
        row: selected.row,
        remaining: selected.remaining
    };
}

async function finishCapture(add) {
    if (
        !capture ||
        !getSession() ||
        currentCurrency !== "₩"
    ) return;

    const item = capture;
    const profile = activeProfile;
    const id = item.id;
    const isBP2 = item.schemaVersion === 2;

    if (isBP2 && inboxJournalConflict(item)) {
        statusLine.textContent =
            "Conflicting notification identity. " +
            "The alert has been retained.";
        return;
    }

    const journal = isBP2
        ? inboxJournalMatch(item)
        : null;

    if (journal) {
        if (!(await inboxDecisionSaved(item))) {
            statusLine.textContent =
                "Notification decision is not synchronized.";
            return;
        }

        if (activeProfile !== profile || !getSession() || currentCurrency !== "₩") return;

        await inboxRequest("ack", id);

        capture = null;

        await loadCapture();

        return;
    }

    const previousData = [...data];

    const previousReconciliation = JSON.parse(
        JSON.stringify(getReconciliation())
    );

    let decision = "rejected";
    let transactionId = null;
    let note = null;

    try {
        if (add) {
            const amount = Number(
                inboxField("inboxAmount").value
            );

            if (!inboxValidAmount(amount)) {
                statusLine.textContent =
                    "Enter a valid positive KRW amount.";
                return;
            }

            const conflictingRow = isBP2 && data.some(
                row => row.id === id &&
                    !inboxSameEvent(item, row.metadata)
            );

            if (conflictingRow) {
                throw Error(
                    "Transaction ID conflicts with existing evidence. " +
                    "Notification retained."
                );
            }

            const existing = data.find(
                row => row.id === id ||
                    inboxSameEvent(item, row.metadata)
            );

            const conflict = isBP2 && data.some(
                row =>
                    row.metadata?.eventId === item.eventId &&
                    !inboxSameEvent(item, row.metadata)
            );

            if (conflict) {
                statusLine.textContent =
                    "Conflicting event ID. Alert retained.";
                return;
            }

            const choice = existing
                ? {
                    action: "duplicate",
                    row: existing
                }
                : isBP2 && amount !== item.amount
                    ? (
                        confirm(
                            "Record this transaction using the corrected amount?"
                        )
                            ? { action: "new" }
                            : { action: "cancel" }
                    )
                    : inboxChooseSettlement(item);

            if (
                isBP2 &&
                amount !== item.amount &&
                choice.action !== "new" &&
                choice.action !== "cancel"
            ) {
                throw Error(
                    "Corrected amounts cannot be linked automatically. " +
                    "Verify the transaction before recording it."
                );
            }

if (choice.action === "cancel") {
                return;
            }

            if (choice.action === "refund") {
                if (
                    amount !== item.amount ||
                    amount > choice.remaining
                ) {
                    throw Error(
                        "Refund amount does not match verified evidence."
                    );
                }

                const row = validateTransaction({
                    id,
                    source: item.source,
                    name: "Refund: " +
                        choice.row.name.slice(0, 140),
                    amount,
                    date: inboxField("inboxDate").value,
                    category: "Refund",
                    metadata: item
                });

                data.push(row);

                transactionId = row.id;
                decision = "refund";
                note = "Refund of " + choice.row.id;

            } else if (choice.action === "transfer") {
                const updated = validateTransaction({
                    ...choice.row,
                    category: "Transfer"
                });

                data = data.map(row =>
                    row.id === updated.id
                        ? updated
                        : row
                );

                transactionId = updated.id;
                decision = "transfer";
                note = "User confirmed both sides of an internal transfer.";

            } else if (choice.action === "duplicate") {
                if (
                    !confirm(
                        "Link this notification to " +
                        choice.row.name +
                        " without adding another transaction?"
                    )
                ) {
                    return;
                }

                decision = "duplicate";
                transactionId = choice.row.id;

                note =
                    "User confirmed duplicate notification.";

            } else {
                const selected = inboxField("inboxCategory").value;
                const category = parentCategory(selected) || selected;
                const subcategory = category === selected ? undefined : selected;

                const row = validateTransaction({
                    id,
                    source: item.source,
                    name: inboxField("inboxName")
                        .value.trim(),
                    amount,
                    date: inboxField("inboxDate").value,
                    category, subcategory,
                    metadata: isBP2
                        ? item
                        : undefined
                });

                data.push(row);

                transactionId = row.id;

                decision = category === "Transfer"
                    ? "transfer"
                    : category === "Refund"
                        ? "refund"
                        : "recorded";

                if (item.amount !== amount) {
                    note =
                        "Ledger amount manually corrected.";
                }
            }

        } else {
            note = "Notification rejected by user.";
        }

        if (isBP2) {
            recordJournalEvent(
                item,
                decision,
                transactionId,
                note
            );
        }

        if (await save() === false) {
            throw Error("Save failed");
        }

    } catch (error) {
        if (activeProfile === profile) {
            data = previousData;

            profile.reconciliation =
                previousReconciliation;

            statusLine.textContent =
                "Could not save notification decision: " +
                error.message;
        }

        return;
    }

    if (activeProfile !== profile || !getSession() || currentCurrency !== "₩") return;

    render();

    if (!(await inboxDecisionSaved(item))) {
        statusLine.textContent =
            "Decision saved locally. Sync in Profile " +
            "before clearing this notification.";
        return;
    }

    if (
        activeProfile !== profile || !getSession() || currentCurrency !== "₩") return;

    await inboxRequest("ack", id);

    capture = null;

    await loadCapture();
}

reviewForm.onsubmit = event => {
    event.preventDefault();

    runInbox(() => finishCapture(true));
};

inboxField("skipCapture").onclick = () => {
    if (
        confirm(
            "Discard this capture without adding it? " +
            "This removes it from the inbox."
        )
    ) {
        runInbox(() => finishCapture(false));
    }
};














