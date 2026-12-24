
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

function createContext(extra = {}) {
    const context = vm.createContext({
        console,
        crypto: webcrypto,
        TextEncoder,
        TextDecoder,
        Uint8Array,
        atob,
        btoa,
        ...extra
    });

    context.self = context;

    return context;
}

const browser = createContext({
    decode: value => Uint8Array.from(
        atob(value),
        c => c.charCodeAt(0)
    )
});

vm.runInContext(
    fs.readFileSync("../nacl-fast.min.js", "utf8"),
    browser
);

vm.runInContext(
    fs.readFileSync("public/secure.js", "utf8"),
    browser
);

const keys = vm.runInContext(`
    (() => {
        const pair = nacl.box.keyPair();

        return {
            publicKey: btoa(
                String.fromCharCode(...pair.publicKey)
            ),
            secretKey: btoa(
                String.fromCharCode(...pair.secretKey)
            )
        };
    })()
`, browser);

browser.testPublicKey = keys.publicKey;

const sender = vm.runInContext(
    "makeSenderV2(testPublicKey)",
    browser
);

assert.equal(typeof sender, "string");

console.log("PASS: Scriptable sender generated");

assert.ok(!sender.includes(keys.secretKey));

console.log("PASS: Private key excluded from sender");

async function runSender(parameter) {
    let output;
    let completed = false;

    class MockWebView {
        constructor() {
            this.context = createContext();
        }

        async loadHTML() {}

        async evaluateJavaScript(code) {
            return vm.runInContext(
                code,
                this.context
            );
        }
    }

    const scriptable = createContext({
        args: {
            shortcutParameter: parameter
        },

        WebView: MockWebView,

        Script: {
            setShortcutOutput(value) {
                output = value;
            },

            complete() {
                completed = true;
            }
        }
    });

    await vm.runInContext(
        "(async () => {\n" +
        sender +
        "\n})()",
        scriptable
    );

    assert.equal(completed, true);

    return output;
}

function decrypt(sealed) {
    browser.testPacket = sealed;
    browser.testSecret = keys.secretKey;

    return vm.runInContext(`
        unsealAlert(
            {
                id: "sender-test-row",
                sealed: testPacket
            },
            testSecret,
            null
        )
    `, browser);
}

const now = new Date();

const korea = new Date(
    now.getTime() + 9 * 3600000
);

const date = korea.toISOString()
    .slice(0, 10)
    .replaceAll("-", ".");

const shortDate = korea.toISOString()
    .slice(5, 10)
    .replace("-", "/");

const time = korea.toISOString()
    .slice(11, 16);

const cases = [
    {
        source: "SOL Global",
        text:
            "입금 500,000원\n" +
            date + " " + time + ":00\n" +
            "급여",
        amount: 500000,
        direction: "incoming"
    },
    {
        source: "SOL Global",
        text:
            "출금 4,900원\n" +
            date + " " + time + ":00\n" +
            "CU",
        amount: 4900,
        direction: "outgoing"
    },
    {
        source: "Shinhan Card",
        text:
            "APPROVAL\n" +
            shortDate + " " + time +
            "\nKRW 4,900\nCU",
        amount: 4900,
        direction: "outgoing"
    },
    {
        source: "Hyundai Card",
        text:
            "체크 승인 4,900원 일시불\n" +
            shortDate + " " + time +
            "\nCU",
        amount: 4900,
        direction: "outgoing"
    }
];

for (const [index, test] of cases.entries()) {
    const eventId = "sender-test-" + index;

    const input = {
        source: test.source,
        text: test.text,
        eventId,
        receivedAt: now.toISOString()
    };

    const sealed = await runSender(
        JSON.stringify(input)
    );

    assert.equal(typeof sealed, "string");
    assert.equal(sealed.length, 1467);
    assert.ok(sealed.startsWith("BP2"));

    const item = decrypt(sealed);

    assert.equal(item.source, test.source);
    assert.equal(item.amount, test.amount);
    assert.equal(item.direction, test.direction);
    assert.equal(item.eventId, eventId);
    assert.equal(item.currency, "KRW");

    console.log(
        "PASS: " +
        test.source +
        " | " +
        test.direction +
        " | KRW " +
        test.amount
    );
}

await assert.rejects(
    () => runSender("Invalid JSON")
);

console.log("PASS: Invalid JSON rejected");

await assert.rejects(
    () => runSender(JSON.stringify({
        source: "SOL Global"
    }))
);

console.log("PASS: Missing notification fields rejected");

await assert.rejects(
    () => runSender(4900)
);

console.log("PASS: Invalid input type rejected");

console.log("\nAll sender tests passed.");
