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

const publicKey =
    "/FSqKzHoXgionPYgHuvl12PI8mNH0Gvp5BHBjbHdim4=";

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
