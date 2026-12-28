
let activeProfile = null;
let pendingWrites = 0;
let writes = Promise.resolve();

const getSession = () => activeProfile?.user;

const encode = value =>
    new TextEncoder().encode(value);

const base64 = bytes =>
    Array.from(bytes).reduce((out, b, i) =>
        i % 24576
            ? out
            : out + btoa(
                String.fromCharCode(
                    ...bytes.subarray(i, i + 24576)
                )
            ), "");

const decode = str =>
    Uint8Array.from(atob(str), c => c.charCodeAt(0));

const JOURNAL_VERSION = 1;

const JOURNAL_DECISIONS = [
    "recorded",
    "duplicate",
    "rejected",
    "transfer",
    "refund"
];

function emptyReconciliation() {
    return {
        version: JOURNAL_VERSION,
        events: [],
        accounts: []
    };
}

function validReconciliationId(value) {
    return typeof value === "string" &&
        /^[A-Za-z0-9_-]{1,80}$/.test(value) &&
        !(value in Object.prototype);
}

function reconciliationText(value, max = 200) {
    if (value === undefined || value === null) {
        return null;
    }

    if (typeof value !== "string") {
        throw Error("Invalid reconciliation text");
    }

    const result = value.trim();

    if (result.length > max) {
        throw Error("Reconciliation text too long");
    }

    return result || null;
}

function reconciliationTime(value) {
    if (typeof value !== "string") {
        throw Error("Invalid reconciliation timestamp");
    }

    const timestamp = Date.parse(value);

    if (!Number.isFinite(timestamp)) {
        throw Error("Invalid reconciliation timestamp");
    }

    return new Date(timestamp).toISOString();
}

function validateJournalEntry(input) {
    if (!input || typeof input !== "object") {
        throw Error("Invalid journal entry");
    }

    const {
        eventId,
        decision,
        transactionId,
        processedAt,
        metadata
    } = input;

    if (
        !validReconciliationId(eventId) ||
        !JOURNAL_DECISIONS.includes(decision)
    ) {
        throw Error("Invalid journal entry");
    }

    if (
        transactionId != null &&
        !validReconciliationId(transactionId)
    ) {
        throw Error("Invalid linked transaction");
    }

    if (
        decision !== "rejected" &&
        !transactionId
    ) {
        throw Error("Transaction link required");
    }

    const event = validateTransactionMetadata(metadata, true);

    if (decision === "rejected" && transactionId != null) {
        throw Error("Rejected notification cannot link to a transaction");
    }

    if (event.eventId !== eventId) {
        throw Error("Journal event ID mismatch");
    }

    return {
        eventId,
        decision,
        transactionId: transactionId ?? null,
        processedAt: reconciliationTime(processedAt),
        metadata: event,
        note: reconciliationText(input.note, 500)
    };
}

function isValidMaskedAccountId(value) {
    if (typeof value !== "string") {
        return false;
    }

    const identifier = value.trim();

    if (
        identifier.length < 4 ||
        identifier.length > 80
    ) {
        return false;
    }

    if (!/^[0-9*•●-]+$/.test(identifier)) {
        return false;
    }

    const digits = identifier.match(/[0-9]/g) || [];
    const masks = identifier.match(/[*•●]/g) || [];

    return (
        digits.length >= 3 &&
        digits.length <= 10 &&
        masks.length >= 2
    );
}

// Only use contiguous visible ends. A hidden digit must never be guessed.
function maskedIdentifier(value) {
    if (!isValidMaskedAccountId(value)) return null;
    const compact = value.trim().replace(/-/g, "");
    const first = compact.match(/^\d{1,3}/)?.[0] || "";
    const last = compact.match(/\d{1,4}$/)?.[0] || "";
    if (first.length + last.length < 3) return null;
    return first ? first + "-****" + (last ? "-" + last : "") : "****" + last;
}

function accountMaskOwners(source, mask, accounts) {
    if (!mask) return [];
    return accounts.filter(account => account.aliases.some(alias =>
        alias.source === source && maskedIdentifier(alias.accountId) === mask
    ));
}

function prepareMapping(input, accounts, editingId) {
    if (/(?:\d[\s.-]*){8}/.test(input.name.normalize("NFKC"))) {
        throw Error("Use a nickname without account or card numbers.");
    }
    const aliases = input.aliases.map(alias => {
        const mask = maskedIdentifier(alias.accountId);
        if (!mask) throw Error("Use only the visible digits from a masked notification.");
        if (accountMaskOwners(alias.source, mask, accounts).some(a => a.id !== editingId)) {
            throw Error("This source and masked ID already identify another account.");
        }
        return {source:alias.source, accountId:mask};
    });
    return {...input, aliases};
}

function validateAccountMapping(input) {
    if (!input || typeof input !== "object") {
        throw Error("Invalid account mapping");
    }

    if (!validReconciliationId(input.id)) {
        throw Error("Invalid account ID");
    }

    const name = reconciliationText(input.name, 100);

    if (!name) {
        throw Error("Account name required");
    }

    if (!["bank", "card", "wallet", "transit"].includes(
        input.type
    )) {
        throw Error("Invalid account type");
    }

    if (typeof input.owned !== "boolean") {
        throw Error("Invalid account ownership");
    }

    if (
        !Array.isArray(input.aliases) ||
        input.aliases.length === 0
    ) {
        throw Error("At least one account alias is required");
    }

    const supportedSources = [
        "SOL Global",
        "Shinhan",
        "Shinhan Card",
        "KB",
        "Hyundai Card",
        "T-money",
        "Wallet",
        "KakaoTalk"
    ];

    const aliases = input.aliases.map(alias => {
        if (!alias || typeof alias !== "object") {
            throw Error("Invalid account alias");
        }

        const source = reconciliationText(
            alias.source, 80
        );

        const accountId = reconciliationText(
            alias.accountId, 80
        );

        if (!supportedSources.includes(source)) {
            throw Error("Unsupported notification source");
        }

        if (!isValidMaskedAccountId(accountId)) {
            throw Error("Invalid masked account identifier");
        }

        return {
            source,
            accountId
        };
    });

    const aliasKeys = aliases.map(alias =>
        JSON.stringify([
            alias.source,
            alias.accountId
        ])
    );

    if (
        new Set(aliasKeys).size !== aliasKeys.length
    ) {
        throw Error("Duplicate account alias");
    }

    return {
        id: input.id,
        name,
        type: input.type,
        owned: input.owned,
        aliases
    };
}

function validateReconciliation(input) {
    if (input === undefined || input === null) {
        return emptyReconciliation();
    }

    if (
        input.version !== JOURNAL_VERSION ||
        !Array.isArray(input.events) ||
        !Array.isArray(input.accounts)
    ) {
        throw Error("Invalid reconciliation state");
    }

    const events = input.events.map(
        validateJournalEntry
    );

    const accounts = input.accounts.map(
        validateAccountMapping
    );

    const eventIds = events.map(
        event => event.eventId
    );

    const accountIds = accounts.map(
        account => account.id
    );

    if (
        new Set(eventIds).size !== eventIds.length ||
        new Set(accountIds).size !== accountIds.length
    ) {
        throw Error("Duplicate reconciliation ID");
    }

    const aliases = accounts.flatMap(account =>
        account.aliases.map(alias =>
            JSON.stringify([
                alias.source,
                alias.accountId
            ])
        )
    );

    if (new Set(aliases).size !== aliases.length) {
        throw Error("Conflicting account mappings");
    }

    return {
        version: JOURNAL_VERSION,
        events,
        accounts
    };
}

function getReconciliation() {
    if (!activeProfile) {
        throw Error("No active profile");
    }

    if (!activeProfile.reconciliation) {
        activeProfile.reconciliation =
            emptyReconciliation();
    }

    return activeProfile.reconciliation;
}

function findJournalEvent(eventId) {
    return getReconciliation().events.find(
        event => event.eventId === eventId
    ) || null;
}

function journalEventsForTransaction(transactionId) {
    return getReconciliation().events.filter(
        event => event.transactionId === transactionId
    );
}

function recordJournalEvent(
    metadata,
    decision,
    transactionId = null,
    note = null
) {
    const state = getReconciliation();

    if (findJournalEvent(metadata.eventId)) {
        throw Error("Notification already processed");
    }

    const entry = validateJournalEntry({
        eventId: metadata.eventId,
        decision,
        transactionId,
        processedAt: new Date().toISOString(),
        metadata,
        note
    });

    if (
        transactionId &&
        !data.some(row => row.id === transactionId)
    ) {
        throw Error("Linked transaction does not exist");
    }

    state.events.push(entry);

    return entry;
}

function resolveMappedAccount(source, accountId) {
    if (!source || !accountId) {
        return null;
    }

    const matches = accountMaskOwners(source, maskedIdentifier(accountId), getReconciliation().accounts);
    return matches.length === 1 ? matches[0] : null;
}

function sameMappedAccount(first, second) {
    if (
        !first?.source ||
        !second?.source ||
        !first?.accountId ||
        !second?.accountId
    ) {
        return false;
    }

    if (
        first.source === second.source &&
        first.accountId === second.accountId
    ) {
        return true;
    }

    const a = resolveMappedAccount(
        first.source,
        first.accountId
    );

    const b = resolveMappedAccount(
        second.source,
        second.accountId
    );

    return Boolean(a && b && a.id === b.id);
}

function addAccountMapping(input) {
    const state = getReconciliation();
    input = prepareMapping(input, state.accounts);

    const account = validateAccountMapping({
        ...input,
        id: input.id || crypto.randomUUID()
    });

    const candidate = validateReconciliation({
        ...state,
        accounts: [
            ...state.accounts,
            account
        ]
    });

    state.accounts = candidate.accounts;

    return account;
}

function updateAccountMapping(id, input) {
    const state = getReconciliation();
    input = prepareMapping(input, state.accounts, id);

    if (!state.accounts.some(a => a.id === id)) {
        throw Error("Account not found");
    }

    const account = validateAccountMapping({
        ...input,
        id
    });

    const candidate = validateReconciliation({
        ...state,
        accounts: state.accounts.map(
            current => current.id === id
                ? account
                : current
        )
    });

    state.accounts = candidate.accounts;

    return account;
}

function removeAccountMapping(id) {
    const state = getReconciliation();

    state.accounts = state.accounts.filter(
        account => account.id !== id
    );
}

function isOwnedAccount(source, accountId) {
    const account = resolveMappedAccount(
        source,
        accountId
    );

    return account?.owned === true;
}

async function openProfile(
    user,
    password,
    remote = null
) {
    const storage = "bp_vault_" + user;

    const record = remote || JSON.parse(
        localStorage.getItem(storage) || "null"
    );

    const salt = record
        ? record.salt
        : crypto.randomUUID();

    const material = await crypto.subtle.importKey(
        "raw",
        encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );

    const key = await crypto.subtle.deriveKey({
        name: "PBKDF2",
        hash: "SHA-256",
        iterations: 600000,
        salt: encode(
            "budget-v1/" + user + "/" + salt
        )
    }, material, {
        name: "AES-GCM",
        length: 256
    }, false, [
        "encrypt",
        "decrypt"
    ]);

    const profile = {
        user,
        storage,
        key,
        salt,
        cloud: remote
            ? remote.iv
            : record?.cloud
    };

    const legacy = [
        "budgetData_" + user,
        "budgetData_" + user + "_debtPayments",
        "bp_settings_" + user
    ];

    let state;

    if (record) {
        const bytes = await crypto.subtle.decrypt({
            name: "AES-GCM",
            iv: decode(record.iv)
        }, key, decode(record.body));

        state = JSON.parse(
            new TextDecoder().decode(bytes)
        );
    } else {
        const [
            transactions,
            payments,
            settings
        ] = legacy.map(k =>
            JSON.parse(
                localStorage.getItem(k) ?? "null"
            )
        );

        state = {
            transactions: transactions ?? [],
            payments: payments ?? {},
            settings: settings ?? {},
            reconciliation: emptyReconciliation()
        };

        await persist(
            profile,
            JSON.stringify(state)
        );
    }

    profile.reconciliation =
        validateReconciliation(state.reconciliation);

    profile.inbox = state.inbox;
    profile.receiver = state.receiver;

    if (remote) {
        if (
            localStorage.getItem(storage) ||
            legacy.some(k => localStorage.getItem(k))
        ) {
            throw Error("Local records exist");
        }

        localStorage.setItem(
            storage,
            JSON.stringify({
                ...remote,
                cloud: remote.iv
            })
        );
    } else {
        legacy.forEach(k =>
            localStorage.removeItem(k)
        );
    }

    restoreState(state);

    activeProfile = profile;
}

async function persist(profile, json) {
    const {
        storage,
        key,
        salt
    } = profile;

    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const bytes = await crypto.subtle.encrypt({
        name: "AES-GCM",
        iv
    }, key, encode(json));

    localStorage.setItem(
        storage,
        JSON.stringify({
            salt,
            iv: base64(iv),
            body: base64(new Uint8Array(bytes)),
            cloud: profile.cloud
        })
    );

    if (
        profile.cloud &&
        typeof scheduleCloud === "function"
    ) {
        scheduleCloud(profile);
    }
}

let paidRentMonths = [];
function validRentMonths(value) {
    return Array.isArray(value) ? [...new Set(value.filter(month =>
        typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ))] : [];
}

function validStartDay(value){
    return Number.isInteger(value) && value>=1 && value<=28 ? value :
        (typeof friends==="undefined" ? 10 : 1);
}
let cycleDay=validStartDay();

function snapshot() {
    return {
        version: 1,
        transactions: data,
        payments: debtPayments,

        settings: {
            cycleDay,
            paidRentMonths,
            budgetGoals,
            savingsGoals: savingsGoalsList,
            currency: currentCurrency,
            lang: currentLang,
            theme: currentTheme,
            font: currentFont
        }
    };
}

function restoreState({
    transactions,
    payments,
    settings
}) {
    data = transactions;

    debtPayments = payments;

    cycleDay=validStartDay(settings.cycleDay);
    paidRentMonths = validRentMonths(settings.paidRentMonths);
    budgetGoals = settings.budgetGoals ?? {
        Income: 0,
        Expenses: 0,
        Bills: 0,
        Savings: 0,
        Debt: 0
    };

    savingsGoalsList =
        settings.savingsGoals ?? [];

    currentCurrency =
        settings.currency ?? "₩";

    currentLang =
        settings.lang ?? currentLang;

    applyTheme(
        settings.theme ?? currentTheme
    );

    applyFont(
        settings.font ?? currentFont
    );

    applyLanguage();
    updateCurrencySymbols();
}

function save() {
    if (!activeProfile) return;

    const profile = activeProfile;

    const json = JSON.stringify({
        ...snapshot(),

        inbox: profile.inbox,

        receiver: profile.receiver,

        reconciliation: validateReconciliation(
            profile.reconciliation
        )
    });

    pendingWrites++;

    writes = writes
        .then(() => persist(profile, json))
        .catch(() => {
            alert(
                "Changes could not be saved. " +
                "Export a JSON backup before leaving."
            );

            return false;
        })
        .finally(() => pendingWrites--);

    return writes;
}

window.addEventListener(
    "beforeunload",
    event => {
        if (pendingWrites) {
            event.preventDefault();
            event.returnValue = true;
        }
    }
);

function carryForward(month) {
    const [year, number] =
        month.split("-").map(Number);

    const last =
        new Date(year, number, 0).getDate();

    const existing = new Set();
    const series = new Map();

    for (const row of data) {
        const key = JSON.stringify([
            row.source || "",
            row.category,
            row.name.trim().toLowerCase()
        ]);

        const when = row.date.slice(0, 7);

        if (when === month) {
            existing.add(key);
        }

        if (!row.recurring || when >= month) {
            continue;
        }

        const prior = series.get(key);

        if (!prior || prior.date < row.date) {
            series.set(key, row);
        }
    }

    let count = 0;

    for (const [key, row] of series) {
        if (existing.has(key)) continue;

        const day = row.billingDay ??
            Number(row.date.slice(-2));

        // Recurring entries must not inherit
        // the original notification identity.
        const {
            metadata,
            ...recurringRow
        } = row;

        data.push({
            ...recurringRow,

            id: crypto.randomUUID(),

            billingDay: day,

            date: month + "-" +
                String(
                    Math.min(day, last)
                ).padStart(2, "0")
        });

        count++;
    }

    return count;
}

function createBackupV2() {
    if (!activeProfile) {
        throw Error("No active profile");
    }

    return {
        ...snapshot(),
        version: 2,
        exportedAt: new Date().toISOString(),
        reconciliation: validateReconciliation(
            getReconciliation()
        )
    };
}

function parseBackupV2(input) {
    if (
        !input ||
        typeof input !== "object" ||
        ![1, 2].includes(input.version)
    ) {
        throw Error("Unsupported backup version");
    }

    const state = parseBackup({
        ...input,
        version: 1
    });

    const reconciliation = input.version === 2
        ? validateReconciliation(input.reconciliation)
        : emptyReconciliation();

    if (
        input.version === 2 &&
        !input.reconciliation
    ) {
        throw Error("Missing reconciliation history");
    }

    const transactionIds = new Set(
        state.transactions.map(row => row.id)
    );

    for (const entry of reconciliation.events) {
        if (
            entry.decision !== "rejected" &&
            !transactionIds.has(entry.transactionId)
        ) {
            throw Error(
                "Reconciliation references a missing transaction"
            );
        }

        if (
            entry.decision === "refund" &&
            entry.note?.startsWith("Refund of ")
        ) {
            const originalId = entry.note.slice(10);

            if (!transactionIds.has(originalId)) {
                throw Error(
                    "Refund references a missing purchase"
                );
            }
        }
    }

    return {
        ...state,
        reconciliation
    };
}

function parseBackup(input) {
    const {
        version,
        transactions,
        payments,
        settings
    } = input;

    const check = ok => {
        if (!ok) {
            throw new Error("Invalid backup");
        }
    };

    check(
        version === 1 &&
        Array.isArray(transactions) &&
        payments &&
        typeof payments === "object" &&
        !Array.isArray(payments)
    );

    const rows = transactions.map(
        validateTransaction
    );

    check(
        new Set(
            rows.map(row => row.id)
        ).size === rows.length
    );

    const history = {};

    for (
        const [id, entries]
        of Object.entries(payments)
    ) {
        check(
            /^[a-zA-Z0-9_-]{1,80}$/.test(id) &&
            !(id in Object.prototype) &&
            Array.isArray(entries)
        );

        history[id] = entries.map(({
            id,
            amount,
            date,
            note = ""
        }) => {
            validateTransaction({
                id,
                amount,
                date,
                category: "Debt",
                name: "payment"
            });

            check(typeof note === "string");

            return {
                id,
                amount,
                date,
                note
            };
        });
    }

    const {
        budgetGoals,
        savingsGoals,
        currency,
        lang,
        theme,
        font
    } = settings;

    check(
        ["₩", "₨", "$", "€", "£", "₹", "¥"]
            .includes(currency) &&
        ["en", "ko"].includes(lang) &&
        ["light", "dark"].includes(theme) &&
        Number.isInteger(font) &&
        !!FONTS[font]
    );

    const targets = {};

    for (const cat of [
        "Income",
        "Expenses",
        "Bills",
        "Savings",
        "Debt"
    ]) {
        check(
            Number.isFinite(budgetGoals[cat])
        );

        targets[cat] = budgetGoals[cat];
    }

    const goals = savingsGoals.map(({
        name,
        target,
        current
    }) => {
        check(
            typeof name === "string" &&
            Number.isFinite(target) &&
            target > 0 &&
            Number.isFinite(current)
        );

        return {
            name,
            target,
            current
        };
    });

    return {
        transactions: rows,

        payments: history,

        settings: {
            cycleDay: validStartDay(settings.cycleDay),
            paidRentMonths: validRentMonths(settings.paidRentMonths),
            budgetGoals: targets,
            savingsGoals: goals,
            currency,
            lang,
            theme,
            font
        }
    };
}



