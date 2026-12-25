import { parseNotification } from "./parser.mjs";
import assert from "node:assert/strict";

const result = parseNotification({
    source: "KB스타뱅킹",
    text: "TEST님 12/25 12:24 005901-**-***897 TESTUSER 스마트폰출금 1 잔액3,173,281",
    eventId: "kb-test-001",
    receivedAt: "2026-12-25T12:24:12+09:00"
});

console.log(JSON.stringify(result, null, 2));

assert.equal(result.source, "KB");
assert.equal(result.amount, 1);
assert.equal(result.direction, "outgoing");
assert.equal(result.kind, "withdrawal");
assert.equal(result.counterparty, "TESTUSER");
assert.equal(result.accountId, "005901-**-***897");
assert.equal(result.occurredAt, "2026-12-25T03:24:00.000Z");

console.log("PASS: KB transaction parsing");
