function requestBackupPassword(creating = false) {
    return new Promise(resolve => {
        const dialog = document.createElement("dialog");
        dialog.className = "backup-password-dialog";

        const form = document.createElement("form");

        const heading = document.createElement("h2");
        heading.textContent = creating
            ? "Protect your backup"
            : "Unlock your backup";

        const label = document.createElement("label");
        label.textContent = "Backup password";

        const password = document.createElement("input");
        password.type = "password";
        password.required = true;
        password.autocomplete = creating
            ? "new-password"
            : "current-password";

        if (creating) {
            password.minLength = 12;
        }

        label.append(password);
        form.append(heading, label);

        let confirmation = null;

        if (creating) {
            const secondLabel =
                document.createElement("label");

            secondLabel.textContent = "Confirm password";

            confirmation =
                document.createElement("input");

            confirmation.type = "password";
            confirmation.required = true;
            confirmation.minLength = 12;
            confirmation.autocomplete = "new-password";

            secondLabel.append(confirmation);
            form.append(secondLabel);
        }

        const error = document.createElement("p");
        error.className = "backup-password-error";
        error.setAttribute("role", "alert");

        const actions = document.createElement("div");
        actions.className = "backup-password-actions";

        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.textContent = "Cancel";

        const submit = document.createElement("button");
        submit.type = "submit";
        submit.textContent = creating
            ? "Encrypt backup"
            : "Unlock backup";

        let settled = false;

        function finish(value) {
            if (settled) return;
            settled = true;

            password.value = "";

            if (confirmation) {
                confirmation.value = "";
            }

            dialog.close();
            dialog.remove();
            resolve(value);
        }

        cancel.onclick = () => finish(null);

        dialog.addEventListener("cancel", event => {
            event.preventDefault();
            finish(null);
        });

        form.onsubmit = event => {
            event.preventDefault();

            if (
                creating &&
                password.value.length < 12
            ) {
                error.textContent =
                    "Use at least 12 characters.";
                return;
            }

            if (
                confirmation &&
                password.value !== confirmation.value
            ) {
                error.textContent =
                    "Passwords do not match.";
                return;
            }

            finish(password.value);
        };

        actions.append(cancel, submit);
        form.append(error, actions);
        dialog.append(form);
        document.body.append(dialog);

        dialog.showModal();
        password.focus();
    });
}


const BP_BACKUP_FORMAT = "BP-ENCRYPTED-BACKUP";
const BP_BACKUP_VERSION = 1;
const BP_BACKUP_ITERATIONS = 600000;

function backupEncode(bytes) {
    let result = "";

    for (const byte of bytes) {
        result += String.fromCharCode(byte);
    }

    return btoa(result);
}

function backupDecode(value) {
    return Uint8Array.from(
        atob(value),
        character => character.charCodeAt(0)
    );
}

async function backupKey(password, salt) {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt,
            iterations: BP_BACKUP_ITERATIONS,
            hash: "SHA-256"
        },
        material,
        {
            name: "AES-GCM",
            length: 256
        },
        false,
        ["encrypt", "decrypt"]
    );
}

async function encryptBudgetBackup(state, password) {
    if (
        typeof password !== "string" ||
        password.length < 12
    ) {
        throw Error(
            "Use a backup password of at least 12 characters."
        );
    }

    const salt = crypto.getRandomValues(
        new Uint8Array(16)
    );

    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const key = await backupKey(password, salt);

    const plaintext = new TextEncoder().encode(
        JSON.stringify(state)
    );

    const ciphertext = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv,
            additionalData: new TextEncoder().encode(
                BP_BACKUP_FORMAT + ":1"
            ),
            tagLength: 128
        },
        key,
        plaintext
    );

    return {
        format: BP_BACKUP_FORMAT,
        version: BP_BACKUP_VERSION,
        algorithm: "AES-256-GCM",
        kdf: "PBKDF2-SHA256",
        iterations: BP_BACKUP_ITERATIONS,
        salt: backupEncode(salt),
        iv: backupEncode(iv),
        ciphertext: backupEncode(
            new Uint8Array(ciphertext)
        )
    };
}

async function decryptBudgetBackup(input, password) {
    if (
        !input ||
        input.format !== BP_BACKUP_FORMAT ||
        input.version !== BP_BACKUP_VERSION ||
        input.algorithm !== "AES-256-GCM" ||
        input.kdf !== "PBKDF2-SHA256" ||
        input.iterations !== BP_BACKUP_ITERATIONS
    ) {
        throw Error("Unsupported encrypted backup");
    }

    const salt = backupDecode(input.salt);
    const iv = backupDecode(input.iv);
    const ciphertext = backupDecode(input.ciphertext);

    if (
        salt.length !== 16 ||
        iv.length !== 12 ||
        ciphertext.length < 16 ||
        ciphertext.length > 20 * 1024 * 1024
    ) {
        throw Error("Invalid encrypted backup");
    }

    const key = await backupKey(password, salt);

    let plaintext;

    try {
        plaintext = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv,
                additionalData: new TextEncoder().encode(
                    BP_BACKUP_FORMAT + ":1"
                ),
                tagLength: 128
            },
            key,
            ciphertext
        );
    } catch {
        throw Error(
            "Incorrect password or damaged backup"
        );
    }

    return JSON.parse(
        new TextDecoder("utf-8", {
            fatal: true
        }).decode(plaintext)
    );
}

function validateBackupReceiver(receiver) {
    if (receiver === null || receiver === undefined) {
        return null;
    }

    if (
        typeof receiver !== "string" ||
        !/^[A-Za-z0-9+/]{43}=$/.test(receiver)
    ) {
        throw Error("Invalid receiver key format");
    }

    const bytes = backupDecode(receiver);

    if (bytes.length !== 32) {
        throw Error("Invalid receiver key length");
    }

    if (backupEncode(bytes) !== receiver) {
        throw Error("Invalid receiver key encoding");
    }

    return receiver;
}

function validateBackupInbox(inbox) {
    if (inbox === null || inbox === undefined) {
        return null;
    }

    if (
        typeof inbox !== "object" ||
        Array.isArray(inbox) ||
        typeof inbox.token !== "string"
    ) {
        throw Error("Invalid inbox configuration");
    }

    const token = inbox.token;

    if (
        token.length < 1 ||
        token.length > 1024 ||
        !/^[\x21-\x7E]+$/.test(token)
    ) {
        throw Error("Invalid inbox credential format");
    }

    return { token };
}

function createSecureBackupState() {
    if (!activeProfile) {
        throw Error("No active profile");
    }

    return {
        ...createBackupV2(),
        secureRecovery: {
            version: 1,
            receiver: validateBackupReceiver(
                activeProfile.receiver
            ),
            inbox: validateBackupInbox(
                activeProfile.inbox
            )
        }
    };
}

function validateSecureBackupState(input) {
    const state = parseBackupV2(input);

    if (!input.secureRecovery) {
        return {
            ...state,
            secureRecovery: null
        };
    }

    if (input.secureRecovery.version !== 1) {
        throw Error("Unsupported recovery version");
    }

    return {
        ...state,
        secureRecovery: {
            version: 1,
            receiver: validateBackupReceiver(
                input.secureRecovery.receiver
            ),
            inbox: validateBackupInbox(
                input.secureRecovery.inbox
            )
        }
    };
}

async function exportEncryptedBackup() {
    if (!activeProfile) return;

    const password = await requestBackupPassword(true);

    if (password === null) return;

    try {
        const state = createSecureBackupState();

        const encrypted = await encryptBudgetBackup(
            state,
            password
        );

        const date = new Date()
            .toISOString()
            .slice(0, 10);

        downloadFile(
            JSON.stringify(encrypted, null, 2),
            "budget-encrypted-" + date + ".bpbackup",
            "application/json"
        );

        showToast("Encrypted backup exported.");

    } catch (error) {
        showToast(
            "Backup failed: " + error.message,
            "error"
        );
    }
}

function importEncryptedBackup() {
    if (!activeProfile) return;

    const profile = activeProfile;
    const input = document.createElement("input");

    input.type = "file";
    input.accept = ".bpbackup";

    input.onchange = async () => {
        const file = input.files[0];

        if (!file) return;

        if (file.size > 30 * 1024 * 1024) {
            showToast("Backup file is too large.", "error");
            return;
        }

        const password = await requestBackupPassword(false);

        if (password === null) return;

        try {
            const encrypted = JSON.parse(
                await file.text()
            );

            const state = await decryptBudgetBackup(
                encrypted,
                password
            );

            if (activeProfile !== profile) {
                throw Error("Active profile changed");
            }

            await restoreSecureBudgetBackup(state);

        } catch (error) {
            showToast(
                "Restore failed: " + error.message,
                "error"
            );
        }
    };

    input.click();
}


async function restoreSecureBudgetBackup(input) {
    if (!activeProfile) {
        throw Error("No active profile");
    }

    const profile = activeProfile;
    const state = validateSecureBackupState(input);

    const previous = JSON.parse(
        JSON.stringify(createBackupV2())
    );

    const previousInbox = profile.inbox;

    const recoveredInbox =
        state.secureRecovery?.inbox || null;

    let nextInbox = previousInbox;

    if (
        recoveredInbox &&
        recoveredInbox.token !== previousInbox?.token
    ) {
        if (!confirm(
            "Restore the saved inbox connection from " +
            "this encrypted backup?"
        )) {
            return false;
        }

        nextInbox = recoveredInbox;
    }

    const previousReceiver = profile.receiver;
    const recoveredReceiver =
        state.secureRecovery?.receiver || null;

    let nextReceiver = previousReceiver;

    if (
        recoveredReceiver &&
        recoveredReceiver !== previousReceiver
    ) {
        const warning = previousReceiver
            ? "This backup contains a different receiver key. " +
              "Replacing your current key may make existing " +
              "notifications unreadable."
            : "Restore the receiver encryption key " +
              "from this backup?";

        if (!confirm(warning)) {
            return false;
        }

        nextReceiver = recoveredReceiver;
    }

    if (!confirm(
        "Replace financial records, settings, account " +
        "mappings and reconciliation history with this " +
        "encrypted backup?"
    )) {
        return false;
    }

    if (activeProfile !== profile) {
        throw Error("Active profile changed");
    }

    try {
        restoreState(state);

        profile.reconciliation =
            state.reconciliation;

        if (nextInbox) {
            profile.inbox = nextInbox;
        } else {
            delete profile.inbox;
        }

        if (nextReceiver) {
            profile.receiver = nextReceiver;
        } else {
            delete profile.receiver;
        }

        if (await save() === false) {
            throw Error("Secure restoration could not be saved");
        }

    } catch (error) {
        if (activeProfile === profile) {
            restoreState(previous);

            profile.reconciliation =
                previous.reconciliation;

            if (previousInbox) {
                profile.inbox = previousInbox;
            } else {
                delete profile.inbox;
            }

            if (previousReceiver) {
                profile.receiver = previousReceiver;
            } else {
                delete profile.receiver;
            }
        }

        throw error;
    }

    if (activeProfile !== profile) {
        return false;
    }

    render();
    renderSavingsGoals();

    showToast("Backup restored. Reload and verify the inbox connection.");

    return true;
}




