
const accountField = id =>
    document.getElementById(id);

const accountDialog =
    accountField("accountManager");

const accountForm =
    accountField("accountMappingForm");

const accountSources = ["SOL Global", "Shinhan Card", "KB", "Hyundai Card", "T-money"];

let accountSaving = false;
let accountProfile = null;

function accountElement(tag, text, className) {
    const element = document.createElement(tag);

    if (text !== undefined) {
        element.textContent = text;
    }

    if (className) {
        element.className = className;
    }

    return element;
}

function accountError(message = "") {
    accountField("mappingError").textContent =
        message;
}

function openAccountManager() {
    if (!activeProfile) return;

    accountProfile = activeProfile;

    resetAccountMapping();
    renderAccountMappings();

    if (!accountDialog.open) {
        accountDialog.showModal();
        accountDialog.scrollTop=0;
    }
}

function addAliasField(alias = {}) {
    const container =
        accountField("mappingAliases");

    const row = accountElement(
        "div",
        undefined,
        "mappingAlias"
    );

    const source = document.createElement("select");

    source.className = "aliasSource";
    source.setAttribute("aria-label", "Notification source");

    // Preserve existing notification aliases when editing older mappings.
    const sources = accountSources.map(name => name==="SOL Global" && alias.source==="Shinhan" ? "Shinhan" : name);
    if(alias.source && !sources.includes(alias.source))sources.push(alias.source);
    for (const name of sources) {
        const option = accountElement(
            "option",
            institution(name)
        );

        option.value = name;

        source.append(option);
    }

    source.value =
        alias.source || accountSources[0];

    const identifier = accountElement("div", undefined, "aliasDigits");
    const mask = maskedIdentifier(alias.accountId) || "";
    function digits(side, limit, initial) {
        const field = document.createElement("input");
        field.className = side;
        field.placeholder = side === "prefix" ? "First 3" : "Last 4";
        field.setAttribute("aria-label", field.placeholder + " visible digits");
        field.inputMode = "numeric";
        field.autocomplete = "off";
        field.maxLength = limit;
        field.pattern = "[0-9]{0," + limit + "}";
        field.value = initial || "";
        field.addEventListener("paste", event => {
            const value = event.clipboardData?.getData("text") || "";
            if (!/^\d+$/.test(value) || value.length > limit) {
                event.preventDefault();
                accountError("Paste only the digits for this field.");
            }
        });
        return field;
    }
    identifier.append(
        digits("prefix", 3, mask.match(/^\d+/)?.[0]),
        accountElement("span", "••••"),
        digits("suffix", 4, mask.match(/\d+$/)?.[0])
    );

    const remove = accountElement(
        "button",
        "Remove",
        "btn-tool"
    );

    remove.type = "button";

    remove.onclick = () => {
        if (!accountSaving) {
            row.remove();
        }
    };

    row.append(
        source,
        identifier,
        remove
    );

    container.append(row);
}

function resetAccountMapping() {
    if (accountSaving) return;

    accountForm.reset();

    accountField("mappingId").value = "";

    accountField("mappingFormTitle").textContent =
        "Add account";

    accountField("mappingOwned").checked = true;

    accountField("mappingAliases").replaceChildren();

    addAliasField();

    accountError();
}

function editAccountMapping(id) {
    if (
        accountSaving ||
        activeProfile !== accountProfile
    ) return;

    const account = getReconciliation()
        .accounts.find(item => item.id === id);

    if (!account) return;

    accountField("mappingId").value =
        account.id;

    accountField("mappingName").value =
        account.name;

    accountField("mappingType").value =
        account.type;

    accountField("mappingOwned").checked =
        account.owned;

    accountField("mappingFormTitle").textContent =
        "Edit account";

    accountField("mappingAliases").replaceChildren();

    for (const alias of account.aliases) {
        addAliasField(alias);
    }

    accountError();
}

function renderAccountMappings() {
    if (!activeProfile) return;

    const container =
        accountField("mappedAccounts");

    container.replaceChildren();

    const accounts =
        getReconciliation().accounts;

    if (!accounts.length) {
        container.append(
            accountElement(
                "p",
                "No financial accounts configured.",
                "mappingHelp"
            )
        );

        return;
    }

    for (const account of accounts) {
        const card = accountElement(
            "section",
            undefined,
            "mappedAccount"
        );

        const title = accountElement(
            "strong",
            account.name
        );

        const description = accountElement(
            "p",
            (["bank","card"].includes(account.type)?"Bank or card":account.type) +
            " · " +
            (account.owned
                ? "Owned account"
                : "External account"),
            "mappingHelp"
        );

        card.append(title, description);

        for (const alias of account.aliases) {
            card.append(
                accountElement(
                    "div",
                    institution(alias.source) +
                    " · " +
                    (maskedIdentifier(alias.accountId) || "••••"),
                    "mappedAliasLabel"
                )
            );
        }

        const actions = accountElement(
            "div",
            undefined,
            "mappingActions"
        );

        const edit = accountElement(
            "button",
            "Edit",
            "btn-tool"
        );

        edit.type = "button";

        edit.onclick = () =>
            editAccountMapping(account.id);

        const remove = accountElement(
            "button",
            "Delete",
            "btn-tool"
        );

        remove.type = "button";

        remove.onclick = () =>
            deleteAccountMapping(account.id);

        actions.append(edit, remove);

        card.append(actions);

        container.append(card);
    }
}



function collectAccountMapping() {
    const aliases = Array.from(
        accountField("mappingAliases")
            .querySelectorAll(".mappingAlias")
    ).map(row => {
        const prefix = row.querySelector(".prefix").value;
        const suffix = row.querySelector(".suffix").value;
        if (!/^\d{0,3}$/.test(prefix) || !/^\d{0,4}$/.test(suffix)) {
            throw Error("Use up to 3 digits on the left and 4 on the right.");
        }
        return {
            source: row.querySelector(".aliasSource").value,
            accountId: prefix + "****" + suffix
        };
    });

    if (!aliases.length) {
        throw Error(
            "Add at least one notification source."
        );
    }

    for (const alias of aliases) {
        if (!alias.accountId) {
            throw Error(
                "Enter every masked account identifier."
            );
        }

        if (!isValidMaskedAccountId(alias.accountId)) {
            throw Error(
                "Enter at least three visible digits across the two fields."
            );
        }
    }

    return {
        name: accountField("mappingName")
            .value.trim(),

        type: accountField("mappingType").value,

        owned: accountField("mappingOwned").checked,

        aliases
    };
}

function setAccountBusy(busy) {
    accountSaving = busy;

    accountDialog
        .querySelectorAll("button,input,select")
        .forEach(element => {
            element.disabled = busy;
        });
}

async function saveAccountMapping(event) {
    event.preventDefault();

    if (
        accountSaving ||
        !activeProfile ||
        activeProfile !== accountProfile
    ) return;

    const profile = activeProfile;

    const previous = JSON.parse(
        JSON.stringify(getReconciliation())
    );

    setAccountBusy(true);

    let success = false;

    try {
        const input = collectAccountMapping();

        const id =
            accountField("mappingId").value;

        if (id) {
            updateAccountMapping(id, input);
        } else {
            addAccountMapping(input);
        }

        if (await save() === false) {
            throw Error("Could not save account.");
        }

        success = true;

    } catch (error) {
        if (activeProfile === profile) {
            profile.reconciliation = previous;
            accountError(error.message);
        }

    } finally {
        setAccountBusy(false);
    }

    if (
        success &&
        activeProfile === profile
    ) {
        resetAccountMapping();
        renderAccountMappings();

        showToast("Account mapping saved.");
    }
}

async function deleteAccountMapping(id) {
    if (
        accountSaving ||
        !activeProfile ||
        activeProfile !== accountProfile
    ) return;

    if (!confirm(
        "Delete this account mapping? " +
        "Existing transactions will remain."
    )) return;

    const profile = activeProfile;

    const previous = JSON.parse(
        JSON.stringify(getReconciliation())
    );

    setAccountBusy(true);

    let success = false;

    try {
        removeAccountMapping(id);

        if (await save() === false) {
            throw Error("Could not delete account.");
        }

        success = true;

    } catch (error) {
        if (activeProfile === profile) {
            profile.reconciliation = previous;
            accountError(error.message);
        }

    } finally {
        setAccountBusy(false);
    }

    if (
        success &&
        activeProfile === profile
    ) {
        resetAccountMapping();
        renderAccountMappings();
    }
}

accountForm.addEventListener(
    "submit",
    saveAccountMapping
);

accountField("addMappingAlias").onclick =
    () => {
        if (!accountSaving) {
            addAliasField();
        }
    };

accountField("resetMapping").onclick =
    resetAccountMapping;

accountDialog.addEventListener(
    "cancel",
    event => {
        if (accountSaving) {
            event.preventDefault();
        }
    }
);


