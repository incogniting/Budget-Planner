import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("../inbox.js", "utf8");

const match = source.match(
    /^async function inboxAutoLinkDuplicate\(.*?^\}/ms
);

assert.ok(match, "Automatic duplicate function missing");

const item = {
    schemaVersion: 2,
    encrypted: true,
    status: "parsed",
    reviewReasons: [],
    id: "notification-002",
    eventId: "event-002",
    source: "Hyundai Card",
    accountId: "****1234",
    amount: 4900,
    currency: "KRW",
    direction: "outgoing",
    reference: "REF001",
    referenceNamespace: "payment-reference"
};

function setup(options = {}) {
    const row = {
        id: "transaction-001",
        amount: 4900,
        metadata: {
            direction: "outgoing",
            currency: "KRW"
        },
        ...options.row
    };

    const profile = {
        reconciliation: {
            version: 1,
            events: [],
            accounts: []
        }
    };

    const calls = [];

    const context = vm.createContext({
        activeProfile: profile,
        currentCurrency: "₩",
        data: [row],

        getSession: () => true,

        inboxValidAmount: amount =>
            Number.isSafeInteger(amount) && amount > 0,

        inboxJournalMatch: () =>
            profile.reconciliation.events[0] || null,

        getReconciliation: () =>
            profile.reconciliation,

        inboxReconciliation: () => ({
            action: options.action || "link_duplicate",
            matches: Array.from(
                { length: options.matchCount ?? 1 },
                () => ({
                    type: options.type || "confirmed_duplicate",
                    row
                })
            )
        }),

        recordJournalEvent: (metadata, decision, transactionId) => {
            calls.push("journal");

            profile.reconciliation.events.push({
                eventId: metadata.eventId,
                decision,
                transactionId
            });
        },

        save: async () => {
            calls.push("save");

            if (options.saveThrows) {
                throw Error("Storage failure");
            }

            return options.save !== false;
        },

        cloudJournalSaved: async () => true,

        inboxDecisionSaved: async () => {
            calls.push("verify");
            return options.sync !== false;
        },

        inboxRequest: async (action, id) => {
            calls.push(action);
            assert.equal(id, item.id);

            if (options.ackThrows) {
                throw Error("Network failure");
            }

            return { ok: true };
        }
    });

    vm.runInContext(match[0], context);

    return {
        context,
        profile,
        calls,
        run: (changes = {}) =>
            context.inboxAutoLinkDuplicate(
                { ...item, ...changes },
                profile
            )
    };
}

async function test(name, fn) {
    await fn();
    console.log("PASS:", name);
}

await test("Confirmed duplicate links without new expense", async () => {
    const t = setup();

    assert.equal(await t.run(), true);
    assert.equal(t.context.data.length, 1);
    assert.equal(t.profile.reconciliation.events.length, 1);

    assert.equal(
        t.profile.reconciliation.events[0].decision,
        "duplicate"
    );

    assert.equal(
        t.profile.reconciliation.events[0].transactionId,
        "transaction-001"
    );
});

await test("Journal verified before acknowledgment", async () => {
    const t = setup();

    await t.run();

    assert.deepEqual(t.calls, [
        "journal", "save", "verify", "ack"
    ]);
});

await test("Probable duplicate requires review", async () => {
    const t = setup({ type: "probable_duplicate" });
    assert.equal(await t.run(), false);
});

await test("Multiple matches require review", async () => {
    const t = setup({ matchCount: 2 });
    assert.equal(await t.run(), false);
});

await test("Missing reference blocks linking", async () => {
    const t = setup();
    assert.equal(await t.run({ reference: null }), false);
});

await test("Missing reference namespace blocks linking", async () => {
    const t = setup();

    assert.equal(
        await t.run({ referenceNamespace: null }),
        false
    );
});

await test("Different amount blocks linking", async () => {
    const t = setup({ row: { amount: 7000 } });
    assert.equal(await t.run(), false);
});

await test("Different direction blocks linking", async () => {
    const t = setup();

    assert.equal(
        await t.run({ direction: "incoming" }),
        false
    );
});

await test("Different currency blocks linking", async () => {
    const t = setup();
    assert.equal(await t.run({ currency: "USD" }), false);
});

await test("Failed save rolls back journal", async () => {
    const t = setup({ save: false });

    assert.equal(await t.run(), false);
    assert.equal(t.profile.reconciliation.events.length, 0);
    assert.equal(t.calls.includes("ack"), false);
});

await test("Storage exception rolls back journal", async () => {
    const t = setup({ saveThrows: true });

    assert.equal(await t.run(), false);
    assert.equal(t.profile.reconciliation.events.length, 0);
});

await test("Failed synchronization retains notification", async () => {
    const t = setup({ sync: false });

    assert.equal(await t.run(), false);
    assert.equal(t.profile.reconciliation.events.length, 1);
    assert.equal(t.calls.includes("ack"), false);
});

await test("Acknowledgment failure preserves journal", async () => {
    const t = setup({ ackThrows: true });

    await assert.rejects(t.run(), /Network failure/);

    assert.equal(t.profile.reconciliation.events.length, 1);
    assert.equal(t.context.data.length, 1);
});

await test("Repeated processing does not duplicate journal", async () => {
    const t = setup();

    await t.run();

    assert.equal(await t.run(), false);
    assert.equal(t.profile.reconciliation.events.length, 1);
});

console.log("\nAll 14 automatic duplicate tests passed.");
