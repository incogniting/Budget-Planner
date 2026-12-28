
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import * as BPReconciliation from "./reconcile.mjs";

const source = fs.readFileSync(
    "../inbox.js",
    "utf8"
);

const start = source.indexOf(
    "function inboxValidAmount("
);

const end = source.indexOf(
    "function inboxFormatTime(",
    start
);

assert.ok(start >= 0);
assert.ok(end > start);

const context = vm.createContext({
    console,
    data: [],
    window: { BPReconciliation },
    DUPLICATE_WINDOW_MS: 120000,
    getReconciliation: () => ({
        version: 1,
        events: [],
        accounts: []
    }),
    findJournalEvent: () => null,
    journalEventsForTransaction: () => [],
    sameMappedAccount: () => false,
    resolveMappedAccount: () => null
});

const profile = fs.readFileSync("../profile.js","utf8");
vm.runInContext(profile.slice(profile.indexOf("function isValidMaskedAccountId("),profile.indexOf("function prepareMapping(")),context);
vm.runInContext(
    source.slice(start, end),
    context
);

const {
    inboxSameEvent,
    inboxDuplicateCandidates,
    inboxDescribeMatch
} = context;

const original = {
    schemaVersion: 2,
    eventId: "event-001",
    id: "row-001",
    source: "SOL Global",
    accountId: "****1234",
    amount: 4900,
    currency: "KRW",
    direction: "outgoing",
    kind: "withdrawal",
    merchant: "CU",
    counterparty: "CU",
    occurredAt: "2026-12-25T01:30:00Z",
    date: "2026-12-25",
    status: "parsed"
};

context.data = [{
    id: original.id,
    name: "CU",
    amount: 4900,
    date: original.date,
    category: "Expenses",
    metadata: original
}];

function test(name, work) {
    work();
    console.log("PASS: " + name);
}

test("Identical notification retry", () => {
    assert.equal(
        inboxSameEvent(original, {
            ...original,
            id: "row-retry"
        }),
        true
    );
});

test("Conflicting event ID rejected", () => {
    assert.equal(
        inboxSameEvent(original, {
            ...original,
            amount: 5900
        }),
        false
    );
});

const card = {
    ...original,
    id: "row-002",
    eventId: "event-002",
    source: "Hyundai Card",
    kind: "payment",
    occurredAt: "2026-12-25T01:30:05Z"
};

test("Cross-source duplicate candidate", () => {
    assert.equal(
        inboxDuplicateCandidates(card).length,
        1
    );
});

test("Matching merchant identified", () => {
    assert.equal(
        inboxDescribeMatch(
            card,
            context.data[0]
        ),
        "Matching transaction evidence"
    );
});

test("Different merchant requires review", () => {
    const separate = {
        ...card,
        merchant: "GS25",
        counterparty: "GS25"
    };

    assert.equal(
        inboxDuplicateCandidates(separate).length,
        1
    );

    assert.equal(
        inboxSameEvent(original, separate),
        false
    );
});

test("Different amount excluded", () => {
    assert.equal(
        inboxDuplicateCandidates({
            ...card,
            amount: 7000
        }).length,
        0
    );
});

test("120-second boundary included", () => {
    assert.equal(
        inboxDuplicateCandidates({
            ...card,
            occurredAt: "2026-12-25T01:32:00Z"
        }).length,
        1
    );
});

test("Outside duplicate window excluded", () => {
    assert.equal(
        inboxDuplicateCandidates({
            ...card,
            occurredAt: "2026-12-25T01:32:01Z"
        }).length,
        0
    );
});

test("Refund identified for review", () => {
    const refund = {
        ...card,
        direction: "incoming",
        kind: "refund"
    };

    assert.equal(
        inboxDescribeMatch(
            refund,
            context.data[0]
        ),
        "Matching amount with opposite directions"
    );
});

test("Existing notification recognized as exact retry", () => {
    const candidates = inboxDuplicateCandidates(original);

    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].id, context.data[0].id);
});

test("Invalid amount excluded", () => {
    assert.equal(
        inboxDuplicateCandidates({
            ...card,
            amount: null
        }).length,
        0
    );
});

test("Missing timestamp prevents metadata-based matching", () => {
    assert.equal(
        inboxDuplicateCandidates({
            ...card,
            occurredAt: null
        }).length,
        0
    );
});

test("Legacy transaction compatibility", () => {
    context.data = [{
        id: "legacy-001",
        name: "CU",
        amount: 4900,
        date: "2026-12-25",
        category: "Expenses"
    }];

    assert.equal(
        inboxDuplicateCandidates(card).length,
        1
    );
});

test("Empty ledger produces no matches", () => {
    context.data = [];

    assert.equal(
        inboxDuplicateCandidates(card).length,
        0
    );
});

console.log(
    "\nAll 14 inbox reconciliation tests passed."
);

const legacy = {...original, accountId:"005901-**-***897", fromAccount:"005901-**-***897"};
const limited = context.inboxMaskedEvent(legacy);
assert.equal(limited.accountId,"005-****-897");
assert.equal(limited.fromAccount,"005-****-897");
assert.equal(legacy.accountId,"005901-**-***897");
assert.ok(context.inboxSameEvent(legacy,limited));
const unsafe = context.inboxMaskedEvent({...original,accountId:"1234567890123456"});
assert.equal(unsafe.accountId,null);
assert.equal(unsafe.status,"review");
console.log("Masked capture and legacy matching passed.");





