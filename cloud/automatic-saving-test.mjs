import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("../inbox.js", "utf8");

const match = source.match(
    /^async function inboxAutoRecord\(.*?^\}/ms
);

assert.ok(match, "Automatic recording function missing");

const item = {
    schemaVersion: 2,
    id: "row-001",
    eventId: "event-001",
    source: "Hyundai Card",
    amount: 4900,
    merchant: "CU",
    direction: "outgoing",
    kind: "payment",
    date: "2026-12-26"
};

function setup(options = {}) {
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
        data: [],
        getSession: () => true,
        getReconciliation: () => profile.reconciliation,

        inboxCanAutoRecord: () =>
            options.eligible !== false &&
            !profile.reconciliation.events.length,

        inboxAutomaticCategory: () => "Expenses",

        validateTransaction: row => row,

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

        render: () => calls.push("render"),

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
        run: () => context.inboxAutoRecord(
            item, [], profile
        )
    };
}

async function test(name, fn) {
    await fn();
    console.log("PASS:", name);
}

await test("Successful automatic recording", async () => {
    const t = setup();

    assert.equal(await t.run(), true);
    assert.equal(t.context.data.length, 1);
    assert.equal(t.profile.reconciliation.events.length, 1);
});

await test("Save occurs before acknowledgment", async () => {
    const t = setup();

    await t.run();

    assert.deepEqual(t.calls, [
        "journal", "save", "render", "verify", "ack"
    ]);
});

await test("Failed save rolls back ledger and journal", async () => {
    const t = setup({ save: false });

    assert.equal(await t.run(), false);
    assert.equal(t.context.data.length, 0);
    assert.equal(t.profile.reconciliation.events.length, 0);
    assert.equal(t.calls.includes("ack"), false);
});

await test("Storage exception preserves notification", async () => {
    const t = setup({ saveThrows: true });

    assert.equal(await t.run(), false);
    assert.equal(t.context.data.length, 0);
    assert.equal(t.profile.reconciliation.events.length, 0);
    assert.equal(t.calls.includes("ack"), false);
});

await test("Failed synchronization prevents acknowledgment", async () => {
    const t = setup({ sync: false });

    assert.equal(await t.run(), false);
    assert.equal(t.context.data.length, 1);
    assert.equal(t.calls.includes("ack"), false);
});

await test("Acknowledgment failure preserves saved record", async () => {
    const t = setup({ ackThrows: true });

    await assert.rejects(t.run(), /Network failure/);

    assert.equal(t.context.data.length, 1);
    assert.equal(t.profile.reconciliation.events.length, 1);
});

await test("Repeated processing does not duplicate record", async () => {
    const t = setup();

    await t.run();

    assert.equal(await t.run(), false);
    assert.equal(t.context.data.length, 1);
});

await test("Ineligible notification remains untouched", async () => {
    const t = setup({ eligible: false });

    assert.equal(await t.run(), false);
    assert.equal(t.context.data.length, 0);
    assert.equal(t.calls.length, 0);
});

console.log("\nAll 8 automatic saving tests passed.");
