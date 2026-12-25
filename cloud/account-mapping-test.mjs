import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("../profile.js", "utf8");

const match = source.match(
    /^function isValidMaskedAccountId\(.*?^\}/ms
);

assert.ok(match, "Account validator missing");

const context = vm.createContext({});

vm.runInContext(match[0], context);

const validate = context.isValidMaskedAccountId;

const cases = [
    ["KB masked account", "005901-**-***897", true],
    ["Shinhan masked account", "110-***-1234", true],
    ["Card last four digits", "****1234", true],
    ["Masked card", "1234-****-****-5678", true],
    ["Bullet masking", "••••1234", true],
    ["Circle masking", "●●●●1234", true],
    ["Masked last three digits", "***897", true],
    ["Full account number", "005901-123456-897", false],
    ["Full card number", "1234-5678-9012-3456", false],
    ["Unmasked short identifier", "1234", false],
    ["Empty identifier", "", false],
    ["Missing visible digits", "********", false],
    ["Invalid characters", "account1234", false],
    ["Excessive visible digits", "123456789012**", false],
    ["Insufficient masking", "1234567890*", false],
    ["Null identifier", null, false]
];

for (const [name, input, expected] of cases) {
    assert.equal(validate(input), expected, name);
    console.log("PASS:", name);
}

console.log("\nAll 16 account validation tests passed.");

