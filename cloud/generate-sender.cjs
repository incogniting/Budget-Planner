const fs = require("node:fs");
const vm = require("node:vm");

const context = vm.createContext({
    console,
    Uint8Array,
    TextEncoder,
    TextDecoder,
    atob,
    btoa,

    decode(value) {
        return Uint8Array.from(
            Buffer.from(value, "base64")
        );
    },

    base64(value) {
        return Buffer.from(value).toString("base64");
    }
});

const source = fs.readFileSync(
    "public/secure.js",
    "utf8"
);

vm.runInContext(source, context);

// Keep the recipient specific to this PC and outside the checkout.
const path = require("node:path");
const keyFile = process.env.BP_RECEIVER_KEY_FILE || (process.env.LOCALAPPDATA &&
    path.join(process.env.LOCALAPPDATA, "BudgetPlanner", "receiver-public-key.txt"));
if (!keyFile || !fs.existsSync(keyFile)) {
    throw Error("Choose Copy iPhone script in the dashboard or set BP_RECEIVER_KEY_FILE to your local receiver public key file.");
}
const publicKey = fs.readFileSync(keyFile, "utf8").trim();
if (!/^[A-Za-z0-9+/]{43}=$/.test(publicKey) ||
    Buffer.from(publicKey, "base64").length !== 32 ||
    Buffer.from(publicKey, "base64").toString("base64") !== publicKey) {
    throw Error("Invalid receiver public key");
}

const sender = vm.runInContext(
    `makeSenderV2(${JSON.stringify(publicKey)})`,
    context
);

if (
    typeof sender !== "string" ||
    !sender.includes("BP2") ||
    !sender.includes("Script.setShortcutOutput")
) {
    throw new Error("Invalid generated sender");
}

fs.writeFileSync(
    "Budget Seal V2.js",
    sender,
    "utf8"
);

console.log("Budget Seal V2.js generated successfully.");
console.log("Script size:", sender.length, "characters");
