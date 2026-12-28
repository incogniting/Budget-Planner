import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync("../profile.js", "utf8");

function extract(name) {
    const pattern = new RegExp(
        "^function " + name + "\\(.*?^\\}",
        "ms"
    );

    const match = source.match(pattern);

    assert.ok(match, "Missing function: " + name);

    return match[0];
}

const context = vm.createContext({
    JOURNAL_VERSION: 1,

    validateJournalEntry: event => event
});

for (const name of [
    "validReconciliationId",
    "reconciliationText",
    "emptyReconciliation",
    "isValidMaskedAccountId",
    "maskedIdentifier",
    "accountMaskOwners",
    "prepareMapping",
    "validateAccountMapping",
    "validateReconciliation",
    "resolveMappedAccount",
    "sameMappedAccount",
    "addAccountMapping",
    "updateAccountMapping"
]) {
    vm.runInContext(extract(name), context);
}

const kb = {
    id: "kb-account",
    name: "KB Kookmin Bank",
    type: "bank",
    owned: true,
    aliases: [
        {
            source: "KB",
            accountId: "005901-**-***897"
        }
    ]
};

const shinhan = {
    id: "shinhan-account",
    name: "Shinhan Bank",
    type: "bank",
    owned: true,
    aliases: [
        {
            source: "SOL Global",
            accountId: "110-***-1234"
        },
        {
            source: "Shinhan",
            accountId: "110-***-1234"
        }
    ]
};

function state(accounts = []) {
    return {
        version: 1,
        events: [],
        accounts
    };
}

let currentState = state([kb, shinhan]);

context.getReconciliation = () => currentState;

const validate = context.validateAccountMapping;
const reconcile = context.validateReconciliation;

function test(name, fn) {
    fn();
    console.log("PASS:", name);
}

test("Valid KB account", () => {
    assert.equal(validate(kb).id, kb.id);
});

test("Multiple aliases for one account", () => {
    assert.equal(validate(shinhan).aliases.length, 2);
});

test("External account ownership preserved", () => {
    assert.equal(
        validate({ ...kb, owned: false }).owned,
        false
    );
});

test("Missing ownership rejected", () => {
    assert.throws(() =>
        validate({ ...kb, owned: undefined })
    );
});

test("Invalid ownership rejected", () => {
    assert.throws(() =>
        validate({ ...kb, owned: "true" })
    );
});

test("Empty aliases rejected", () => {
    assert.throws(() =>
        validate({ ...kb, aliases: [] })
    );
});

test("Unsupported source rejected", () => {
    assert.throws(() =>
        validate({
            ...kb,
            aliases: [{
                source: "Unknown Bank",
                accountId: "****1234"
            }]
        })
    );
});

test("Full account number rejected", () => {
    assert.throws(() =>
        validate({
            ...kb,
            aliases: [{
                source: "KB",
                accountId: "005901123456897"
            }]
        })
    );
});

test("Duplicate aliases within account rejected", () => {
    assert.throws(() =>
        validate({
            ...kb,
            aliases: [
                kb.aliases[0],
                kb.aliases[0]
            ]
        })
    );
});

test("Duplicate account IDs rejected", () => {
    assert.throws(() =>
        reconcile(state([kb, kb]))
    );
});

test("Conflicting aliases across accounts rejected", () => {
    assert.throws(() =>
        reconcile(state([
            kb,
            {
                ...kb,
                id: "another-account"
            }
        ]))
    );
});

test("Distinct accounts accepted", () => {
    assert.equal(
        reconcile(state([kb, shinhan])).accounts.length,
        2
    );
});

test("Correct KB account resolution", () => {
    const account = context.resolveMappedAccount(
        "KB",
        "005901-**-***897"
    );

    assert.equal(account.id, kb.id);
});

test("Unknown account remains unresolved", () => {
    assert.equal(
        context.resolveMappedAccount("KB", "****9999"),
        null
    );
});

test("Cross-source aliases resolve to same account", () => {
    assert.equal(
        context.sameMappedAccount(
            shinhan.aliases[0],
            shinhan.aliases[1]
        ),
        true
    );
});

test("Different accounts remain distinct", () => {
    assert.equal(
        context.sameMappedAccount(
            kb.aliases[0],
            shinhan.aliases[0]
        ),
        false
    );
});

test("Empty legacy reconciliation accepted", () => {
    assert.equal(reconcile(undefined).accounts.length, 0);
});

test("Valid serialized account state restored", () => {
    const restored = reconcile(
        JSON.parse(JSON.stringify(state([kb, shinhan])))
    );

    assert.equal(restored.accounts.length, 2);
    assert.equal(restored.accounts[0].owned, true);
});

test("Invalid serialized account state rejected", () => {
    const invalid = {
        ...kb,
        aliases: [{
            source: "KB",
            accountId: "1234567890123456"
        }]
    };

    assert.throws(() =>
        reconcile(
            JSON.parse(JSON.stringify(state([invalid])))
        )
    );
});

test("Conflicting account creation rejected without mutation", () => {
    currentState = state([kb, shinhan]);

    assert.throws(() =>
        context.addAccountMapping({
            ...kb,
            id: "conflicting-account"
        })
    );

    assert.equal(currentState.accounts.length, 2);
});

test("Conflicting account update rejected without mutation", () => {
    currentState = state([kb, shinhan]);

    const before = JSON.stringify(currentState);

    assert.throws(() =>
        context.updateAccountMapping(
            shinhan.id,
            {
                ...shinhan,
                aliases: kb.aliases
            }
        )
    );

    assert.equal(JSON.stringify(currentState), before);
});

test("Only visible ends retained, including leading zeros", () => {
    const mask = context.maskedIdentifier;
    assert.equal(mask("005901-**-***897"), "005-****-897");
    assert.equal(mask("1234-****-****-5678"), "123-****-5678");
    assert.equal(mask("001-•••-0004"), "001-****-0004");
    assert.equal(mask("****1234"), "****1234");
    assert.equal(mask("1234567890123456"), null);
});

test("Equivalent masked aliases cannot claim another account", () => {
    const input = {...kb, aliases:[{source:"KB",accountId:"005****897"}]};
    assert.throws(() => context.prepareMapping(input,[kb]));
    assert.equal(context.prepareMapping(input, [kb], kb.id).aliases[0].accountId, "005-****-897");
    assert.throws(() => context.prepareMapping({...input,name:"005-12345-6789"}, []));
    assert.equal(context.prepareMapping(input, []).aliases[0].accountId,"005-****-897");
});

test("Ambiguous older aliases are not resolved to the first account", () => {
    currentState = state([kb, {...kb,id:"second",aliases:[{source:"KB",accountId:"005222-**-897"}]}]);
    assert.equal(context.resolveMappedAccount("KB","005-****-897"),null);
});

console.log("\nAll 24 profile account tests passed.");
