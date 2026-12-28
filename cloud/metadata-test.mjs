
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync(
    "../script.js",
    "utf8"
);

const start = source.indexOf(
    "function validateTransaction("
);

const end = source.indexOf(
    "function bankOf(",
    start
);

assert.ok(start >= 0);
assert.ok(end > start);

const context = vm.createContext({
    console
});

vm.runInContext(fs.readFileSync("../profile.js","utf8").match(/^function isValidMaskedAccountId\(.*?^\}/ms)[0], context);
vm.runInContext(
    source.slice(start, end),
    context
);

const metadata = {
    schemaVersion: 2,
    eventId: "metadata-test-001",
    source: "Hyundai Card",
    accountId: "****1234",
    amount: 4900,
    currency: "KRW",
    direction: "outgoing",
    kind: "payment",
    merchant: "CU",
    counterparty: "CU",
    fromAccount: "****1234",
    toAccount: null,
    occurredAt: "2026-12-25T01:30:00.000Z",
    receivedAt: "2026-12-25T01:30:05.000Z",
    timePrecision: "second",
    status: "parsed",
    reviewReasons: []
};

const transaction = {
    id: "transaction-test-001",
    name: "CU",
    amount: 4900,
    category: "Expenses",
    date: "2026-12-25",
    source: "Hyundai Card",
    metadata
};

const validate = context.validateTransaction;

const row = validate(transaction);

assert.equal(row.amount, 4900);
console.log("PASS: Transaction amount");

assert.equal(
    row.metadata.eventId,
    metadata.eventId
);
console.log("PASS: Event ID preservation");

assert.equal(row.metadata.merchant, "CU");
console.log("PASS: Merchant preservation");

assert.equal(
    row.metadata.counterparty,
    "CU"
);
console.log("PASS: Counterparty preservation");

assert.equal(
    row.metadata.accountId,
    "****1234"
);
console.log("PASS: Account preservation");

assert.equal(
    row.metadata.direction,
    "outgoing"
);
console.log("PASS: Transaction direction");

assert.equal(
    row.metadata.occurredAt,
    metadata.occurredAt
);
console.log("PASS: Timestamp preservation");

const serialized = JSON.stringify(row);

const restored = validate(
    JSON.parse(serialized)
);

assert.equal(
    JSON.stringify(restored),
    serialized
);
console.log("PASS: JSON serialization round trip");

const legacy = validate({
    id: "legacy-test-001",
    name: "Food",
    amount: 5000,
    category: "Expenses",
    date: "2026-12-25",
    source: "Shinhan"
});

assert.equal(legacy.metadata, undefined);
console.log("PASS: Legacy transaction compatibility");

const shinhan = validate({
    ...transaction,
    source: "Shinhan Card",
    metadata: {
        ...metadata,
        source: "Shinhan Card"
    }
});

assert.equal(
    shinhan.source,
    "Shinhan Card"
);
console.log("PASS: Shinhan Card support");

assert.throws(() => validate({
    ...transaction,
    metadata: {
        ...metadata,
        amount: -4900
    }
}));
console.log("PASS: Invalid amount rejected");

assert.throws(() => validate({
    ...transaction,
    metadata: {
        ...metadata,
        direction: "invalid"
    }
}));
console.log("PASS: Invalid direction rejected");

assert.throws(() => validate({
    ...transaction,
    metadata: {
        ...metadata,
        currency: "USD"
    }
}));
console.log("PASS: Invalid currency rejected");

assert.throws(() => validate({
    ...transaction,
    metadata: {
        ...metadata,
        occurredAt: "invalid-date"
    }
}));
console.log("PASS: Invalid timestamp rejected");

const corrected = validate({
    ...transaction,
    amount: 5000
});

assert.equal(corrected.amount, 5000);
assert.equal(corrected.metadata.amount, 4900);

console.log(
    "PASS: Original notification amount preserved after correction"
);

const sanitized = validate({
    ...transaction,
    metadata: {
        ...metadata,
        unexpectedField: "test"
    }
});

assert.equal(
    sanitized.metadata.unexpectedField,
    undefined
);

console.log("PASS: Unexpected metadata removed");

for (const field of ["accountId","fromAccount","toAccount"]) {
    assert.throws(() => validate({
        ...transaction, metadata:{...metadata,[field]:"1234-5678-9012-3456"}
    }), /Unmasked account/);
}
console.log("\nAll metadata tests passed.");
