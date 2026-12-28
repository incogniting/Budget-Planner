import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("../inbox.js", "utf8");

function extract(name) {
    const pattern = new RegExp(
        "^function " + name + "\\(.*?^\\}",
        "ms"
    );

    const match = source.match(pattern);

    if (!match) {
        throw Error("Missing function: " + name);
    }

    return match[0];
}

const context = vm.createContext({
    data: [],
    inboxJournalMatch: () => null,
    inboxJournalConflict: () => false,
    inboxReconciliation: () => ({
        action: "new_transaction",
        matches: []
    }),
    inboxDuplicateCandidates: () => []
});

for (const name of [
    "inboxValidAmount",
    "inboxEventTime",
    "inboxAutomaticCategory",
    "inboxCompanion",
    "inboxCanAutoRecord"
]) {
    vm.runInContext(extract(name), context);
}

const event = {
    schemaVersion: 2,
    encrypted: true,
    status: "parsed",
    currency: "KRW",
    eventId: "auto-test-001",
    id: "row-001",
    source: "Hyundai Card",
    accountId: "****1234",
    amount: 4900,
    merchant: "CU",
    counterparty: "CU",
    direction: "outgoing",
    kind: "payment",
    date: "2026-12-26",
    occurredAt: "2026-12-26T01:00:00Z",
    reviewReasons: []
};

function test(name, fn) {
    fn();
    console.log("PASS:", name);
}

const category = context.inboxAutomaticCategory;
const eligible = context.inboxCanAutoRecord;

test("Verified payment", () =>
    assert.equal(category(event), "Expenses"));

test("Verified transit fare", () =>
    assert.equal(category({
        ...event, kind: "travel"
    }), "Travel"));

test("Missing amount", () =>
    assert.equal(eligible({
        ...event, amount: null
    }), false));

test("Missing account", () =>
    assert.equal(eligible({
        ...event, accountId: null
    }), false));

test("Missing timestamp", () =>
    assert.equal(eligible({
        ...event, occurredAt: null
    }), false));

test("Missing counterparty", () =>
    assert.equal(eligible({
        ...event, merchant: null, counterparty: null
    }), false));

test("Unencrypted notification", () =>
    assert.equal(eligible({
        ...event, encrypted: false
    }), false));

test("Bank deposit requires review", () =>
    assert.equal(eligible({
        ...event, kind: "deposit", direction: "incoming"
    }), false));

test("Withdrawal requires review", () =>
    assert.equal(eligible({
        ...event, kind: "withdrawal"
    }), false));

test("Refund requires review", () =>
    assert.equal(eligible({
        ...event, kind: "refund"
    }), false));

test("Transfer requires review", () =>
    assert.equal(eligible({
        ...event, kind: "transfer"
    }), false));

test("Rent requires review", () =>
    assert.equal(eligible({
        ...event, rentCandidate: true
    }), false));

test("Parser warning blocks automation", () =>
    assert.equal(eligible({
        ...event, reviewReasons: ["unverified_counterparty"]
    }), false));

test("Overlapping pending payment", () =>
    assert.equal(eligible(event, [{
        ...event,
        eventId: "auto-test-002",
        source: "SOL Global"
    }]), false));

test("Previously recorded transaction", () => {
    context.data = [{ id: event.id }];
    assert.equal(eligible(event), false);
    context.data = [];
});

test("Existing journal decision", () => {
    context.inboxJournalMatch = () => ({ decision: "recorded" });
    assert.equal(eligible(event), false);
    context.inboxJournalMatch = () => null;
});

test("Possible financial duplicate", () => {
    context.inboxDuplicateCandidates = () => [{ id: "other" }];
    assert.equal(eligible(event), false);
    context.inboxDuplicateCandidates = () => [];
});

test("Uncertain reconciliation", () => {
    context.inboxReconciliation = () => ({
        action: "review",
        matches: []
    });
    assert.equal(eligible(event), false);
    context.inboxReconciliation = () => ({
        action: "new_transaction",
        matches: []
    });
});

test("Eligible new transaction", () =>
    assert.equal(eligible(event), true));

console.log("\nAll 19 automatic eligibility tests passed.");
