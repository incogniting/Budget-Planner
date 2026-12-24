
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

    return fields.every(
        field =>
            (first[field] ?? null) ===
            (second[field] ?? null)
    );
}

function inboxDuplicateCandidates(item) {
    if (!inboxValidAmount(item.amount)) {
        return [];
    }

    return data.filter(row => {
        if (row.id === item.id) {
            return false;
        }

        const previous = row.metadata;

        if (
            item.schemaVersion === 2 &&
            previous?.schemaVersion === 2
        ) {
            if (
                item.eventId &&
                item.eventId === previous.eventId
            ) {
                return true;
            }

            if (
                item.amount !== previous.amount ||
                item.currency !== previous.currency
            ) {
                return false;
            }

            const firstTime = inboxEventTime(item);
            const secondTime = inboxEventTime(previous);

            if (
                firstTime !== null &&
                secondTime !== null
            ) {
                return Math.abs(
                    firstTime - secondTime
                ) <= DUPLICATE_WINDOW_MS;
            }
        }

        return (
            row.amount === item.amount &&
            row.date === item.date
        );
    });
}

function inboxDescribeMatch(item, row) {
    const previous = row.metadata;

    if (
        item.eventId &&
        item.eventId === previous?.eventId
    ) {
        return "Repeated or conflicting event ID";
    }

    if (
        previous &&
        item.direction !== "unknown" &&
        previous.direction !== "unknown" &&
        item.direction !== previous.direction
    ) {
        return "Possible refund, reversal or transfer";
    }

    const currentName = inboxNormalizeName(
        item.counterparty || item.merchant
    );

    const previousName = inboxNormalizeName(
        previous?.counterparty ||
        previous?.merchant ||
        row.name
    );

    if (
        currentName &&
        currentName === previousName
    ) {
        return "Matching counterparty and amount";
    }

    return "Matching amount and transaction time or date";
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
            (item.accountId || "Unknown"),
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
            const synced =
                typeof cloudSaved !== "function" ||
                await cloudSaved();

            if (synced && activeProfile === profile) {
                await inboxRequest("ack", item.id);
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
            /\brent\b|월세|방세/i.test(row.name)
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
            " | Possible duplicates: " +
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

async function finishCapture(add) {
    if (
        !capture ||
        !getSession() ||
        currentCurrency !== "₩"
    ) return;

    const item = capture;
    const profile = activeProfile;
    const id = item.id;

    if (add && !data.some(row => row.id === id)) {
        const amount = Number(
            inboxField("inboxAmount").value
        );

        if (!inboxValidAmount(amount)) {
            statusLine.textContent =
                "Enter a valid positive KRW amount.";
            return;
        }

        if (
            item.schemaVersion === 2 &&
            !inboxValidAmount(item.amount)
        ) {
            statusLine.textContent =
                "Original notification amount is invalid. This alert cannot yet be saved with verified metadata.";
            return;
        }

        const candidates =
            inboxDuplicateCandidates(item);

        const conflictingId = candidates.some(row =>
            item.eventId &&
            item.eventId === row.metadata?.eventId &&
            !inboxSameEvent(item, row.metadata)
        );

        if (conflictingId) {
            statusLine.textContent =
                "Conflicting event ID. Do not save until the original transaction has been checked.";
            return;
        }

        if (
            candidates.length &&
            !confirm(
                "Possible duplicate detected. " +
                "Have you confirmed this is a separate transaction?"
            )
        ) {
            return;
        }

        let row;

        try {
            row = validateTransaction({
                id,

                source: item.source,

                name: inboxField("inboxName")
                    .value.trim(),

                amount,

                date: inboxField("inboxDate").value,

                category:
                    inboxField("inboxCategory").value,

                metadata:
                    item.schemaVersion === 2
                        ? item
                        : undefined
            });

        } catch {
            statusLine.textContent =
                "Invalid transaction or metadata. Review the captured information.";
            return;
        }

        data.push(row);

        if (await save() === false) {
            if (activeProfile === profile) {
                data = data.filter(
                    transaction => transaction.id !== id
                );
            }

            statusLine.textContent =
                "Save failed. Transaction remains in the inbox.";

            return;
        }

        if (activeProfile !== profile) return;

        render();
    }

    if (
        add &&
        typeof cloudSaved === "function" &&
        !await cloudSaved()
    ) {
        statusLine.textContent =
            "Saved locally. Sync in Profile before clearing this alert.";

        return;
    }

    if (
        activeProfile !== profile ||
        !getSession()
    ) return;

    await inboxRequest("ack", id);

    capture = null;

    await loadCapture();
}

// ==================================================
// REVIEW ACTIONS
// ==================================================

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
