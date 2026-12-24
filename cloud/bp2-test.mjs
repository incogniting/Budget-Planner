
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

const context = vm.createContext({
    console,
    crypto: webcrypto,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    atob,
    btoa,
    decode: value => Uint8Array.from(
        atob(value),
        c => c.charCodeAt(0)
    )
});

context.self = context;

vm.runInContext(
    fs.readFileSync("../nacl-fast.min.js", "utf8"),
    context
);

vm.runInContext(
    fs.readFileSync("public/secure.js", "utf8"),
    context
);

vm.runInContext(`
    const testKeys = nacl.box.keyPair();

    const publicKey = btoa(
        String.fromCharCode(...testKeys.publicKey)
    );

    const secretKey = btoa(
        String.fromCharCode(...testKeys.secretKey)
    );

    // Load the same parser used by Scriptable.
    eval(parserRules + "\\n" +
        "globalThis.parseNotification = parseNotification;");

    const now = new Date();
    const korea = new Date(
        now.getTime() + 9 * 3600000
    );

    const date = korea.toISOString()
        .slice(0, 10)
        .replaceAll("-", ".");

    const time = korea.toISOString()
        .slice(11, 19);

    const notification = {
        source: "SOL Global",
        text: "출금 4,900원\\nCU\\n" +
            date + " " + time,
        eventId: "bp2-test-001",
        receivedAt: now.toISOString()
    };

    const sealed = sealAlertV2(
        JSON.stringify(notification),
        publicKey
    );

    const decrypted = unsealAlert(
        { id: "test-row", sealed },
        secretKey,
        null
    );

    globalThis.testResult = {
        sealed,
        decrypted
    };

    globalThis.wrongKeyRejected = false;

    try {
        const wrongKey = btoa(
            String.fromCharCode(
                ...nacl.box.keyPair().secretKey
            )
        );

        unsealAlert(
            { id: "test-row", sealed },
            wrongKey,
            null
        );
    } catch {
        globalThis.wrongKeyRejected = true;
    }

    globalThis.tamperingRejected = false;

    try {
        const replacement =
            sealed[100] === "A" ? "B" : "A";

        const tampered =
            sealed.slice(0, 100) +
            replacement +
            sealed.slice(101);

        unsealAlert(
            { id: "test-row", sealed: tampered },
            secretKey,
            null
        );
    } catch {
        globalThis.tamperingRejected = true;
    }

    // Verify that existing BP1 alerts still work.
    const legacy = sealAlert(
        "SOL Global\\n4900\\nwithdrawal",
        publicKey
    );

    globalThis.legacyResult = unsealAlert(
        { id: "legacy-test", sealed: legacy },
        secretKey,
        null
    );
`, context);

const { sealed, decrypted } = context.testResult;

assert.equal(sealed.length, 1467);
assert.ok(sealed.startsWith("BP2"));
console.log("PASS: BP2 packet format");

assert.equal(decrypted.amount, 4900);
console.log("PASS: Transaction amount");

assert.equal(decrypted.source, "SOL Global");
console.log("PASS: Transaction source");

assert.equal(decrypted.direction, "outgoing");
console.log("PASS: Transaction direction");

assert.equal(decrypted.eventId, "bp2-test-001");
console.log("PASS: Persistent event ID");

assert.equal(decrypted.currency, "KRW");
console.log("PASS: Currency");

assert.equal(context.wrongKeyRejected, true);
console.log("PASS: Incorrect key rejected");

assert.equal(context.tamperingRejected, true);
console.log("PASS: Modified ciphertext rejected");

assert.equal(context.legacyResult.amount, 4900);
console.log("PASS: BP1 backward compatibility");

console.log("\nDecrypted transaction:");
console.log(decrypted);

console.log("\nAll BP2 tests passed.");
