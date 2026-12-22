const inboxField = id => document.getElementById(id);
const phoneDialog = inboxField("phoneInbox");
const statusLine = inboxField("inboxStatus");
const reviewForm = inboxField("reviewInbox");
let inboxKey = "", capture = null, inboxBusy = false;
const autoExpenses = inboxField("autoExpenses");
const inboxButton = inboxField("inboxButton");

function startInbox() {
    const saved = activeProfile?.inbox;
    if (!saved?.token) return;
    inboxKey = saved.token;
    autoExpenses.checked = saved.auto === true;
    inboxField("connectInbox").hidden = true;
    inboxField("inboxOptions").hidden = false;
    return pollInbox();
}

function pollInbox() {
    if (!inboxKey || !getSession() || document.hidden || currentCurrency !== "₩" ||
        phoneDialog.open || inboxField("dashboardPage").style.display === "none") return;
    return runInbox(() => loadCapture(true));
}
setInterval(pollInbox, 30000);
phoneDialog.addEventListener("close", pollInbox);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) setTimeout(pollInbox, 100);
});

autoExpenses.onchange = async () => {
    if (autoExpenses.checked && !confirm("Add pending and future payments as expenses without confirmation? The Shortcut cannot verify the merchant or distinguish every refund.")) {
        autoExpenses.checked = false;
        return;
    }
    if (activeProfile.inbox) {
        activeProfile.inbox.auto = autoExpenses.checked;
        if (await save() === false) {
            activeProfile.inbox.auto = autoExpenses.checked = !autoExpenses.checked;
            return;
        }
    }
    if (autoExpenses.checked) statusLine.textContent = "Close this window to enable automatic recording.";
};

inboxField("disconnectInbox").onclick = () => runInbox(async () => {
    const previous = activeProfile.inbox;
    delete activeProfile.inbox;
    if (await save() === false) {
        activeProfile.inbox = previous;
        return;
    }
    inboxKey = "";
    capture = null;
    inboxField("rentRule").textContent = "";
    autoExpenses.checked = false;
    inboxField("inboxOptions").hidden = reviewForm.hidden = true;
    inboxField("connectInbox").hidden = false;
    inboxButton.textContent = "iPhone Inbox";
    statusLine.textContent = "Disconnected on this device.";
});

function openInbox() {
    if (!getSession()) return;
    if (currentCurrency !== "₩") return showToast("Use a KRW profile for this inbox.","error");
    phoneDialog.showModal();
    if (inboxKey) runInbox(loadCapture);
}

async function inboxRequest(action, id) {
    const response = await fetch("inbox.php", {
        method:"POST", redirect:"error", cache:"no-store",
        headers:{"Content-Type":"application/json", Authorization:"Bearer " + inboxKey},
        body:JSON.stringify({action,id})
    });
    if (!response.ok) throw Object.assign(new Error(), {status:response.status});
    return response.json();
}

async function runInbox(work) {
    if (inboxBusy) return;
    inboxBusy = true;
    phoneDialog.querySelectorAll("button,input[type=checkbox]").forEach(btn => btn.disabled = true);
    try {
        await work();
    } catch (error) {
        if ([401,403,422].includes(error.status)) {
            statusLine.textContent = "Read token rejected. Use the dashboard read token from this PC, not the Shortcut token or your password.";
        } else if (error.status) {
            statusLine.textContent = "Inbox unavailable (HTTP " + error.status + "). Try again later.";
        } else {
            statusLine.textContent = "Couldn’t finish syncing. Check your connection and reopen the inbox.";
        }
        inboxButton.textContent = "iPhone Inbox · Retry";
        if ([401,403,422].includes(error.status) || !inboxField("connectInbox").hidden) {
            reviewForm.hidden = inboxField("inboxOptions").hidden = true;
            inboxField("connectInbox").hidden = false;
            inboxKey = "";
            autoExpenses.checked = false;
        }
    } finally {
        inboxBusy = false;
        phoneDialog.querySelectorAll("button,input[type=checkbox]").forEach(btn => btn.disabled = false);
    }
}

async function loadCapture(background = false) {
    reviewForm.hidden = true;
    statusLine.textContent = "Checking inbox…";
    const {items,rentRule} = await inboxRequest("list");
    if (!Array.isArray(items)) throw new Error();
    if (!getSession() || currentCurrency !== "₩") return;
    inboxField("connectInbox").hidden = true;
    inboxField("inboxOptions").hidden = false;
    const rentLabel = inboxField("rentRule");
    rentLabel.hidden = !rentRule;
    rentLabel.textContent = rentRule ? `Rent · ${rentRule.bank} · ₩${rentRule.amount.toLocaleString("en-US")} · Due on day ${rentRule.day} (±${rentRule.window} days). Confirm transfers before recording.` : "";
    const pending = [];
    let added = 0;
    for (const item of items) {
        if (!getSession() || currentCurrency !== "₩") return;
        const {id,amount,date,source,category,merchant} = item;
        if (data.some(row => row.id === id)) {
            await inboxRequest("ack",id);
        } else if (!item.rentCandidate && background && !document.hidden && !phoneDialog.open && autoExpenses.checked &&
            ["Expenses","Travel"].includes(category) && item.kind !== "withdrawal" &&
            !data.some(row => row.date === date && row.amount === amount)) {
            const row = validateTransaction({id,name:merchant || source,amount,date,category,source});
            data.push(row);
            if (await save() === false) {
                data = data.filter(entry => entry.id !== id);
                pending.push(item);
                continue;
            }
            added++;
            render();
            await inboxRequest("ack",id);
        } else pending.push(item);
    }
    if (added) showToast(added + " iPhone expense(s) added.");
    inboxButton.textContent = pending.length ? "iPhone Inbox · Review " + pending.length : "iPhone Inbox · Synced";
    capture = pending[0];
    if (!capture) {
        statusLine.textContent = "Inbox empty. Reopen to refresh.";
        return;
    }
    const {source,merchant,amount,date,category,id} = capture;
    const possible = data.some(row => row.date === date && row.amount === amount);
    const hint = {deposit:"Deposit · Check for transfers from your own account.",
        withdrawal:"Withdrawal · Moving cash to yourself? Choose Transfer.",
        refund:"Refund · Reduces expenses. Check the original charge was recorded.",
        transfer:"Transfer · Excluded from totals. Change category if this was income or spending.",
        review:"Top-up · Check for a transfer between your own accounts."};
    statusLine.textContent = source + " · " + (hint[capture.kind] || "Check the amount and category.") +
        (possible ? " Possible duplicate. Check existing entries." : "");
    inboxField("inboxName").value = merchant || source;
    inboxField("inboxAmount").value = amount;
    inboxField("inboxDate").value = date;
    inboxField("inboxCategory").value = category;
    if (capture.rentCandidate) {
        const recorded = data.some(row => row.category === "Bills" &&
            row.date.slice(0,7) === date.slice(0,7) && /\brent\b|월세|방세/i.test(row.name));
        if (recorded || possible) {
            statusLine.textContent = "Possible duplicate rent payment. Check this month’s bills before adding it.";
        } else {
            inboxField("inboxName").value = "Rent";
            inboxField("inboxCategory").value = "Bills";
            statusLine.textContent = source + " · Possible rent. Confirm this was sent to your landlord. For other transfers, change the name and category.";
        }
    }
    reviewForm.hidden = false;
}

inboxField("connectInbox").onsubmit = event => {
    event.preventDefault();
    inboxKey = inboxField("inboxToken").value.trim().replace(/^Bearer\s+/i,"").replace(/\s/g,"").toLowerCase();
    inboxField("inboxToken").value = "";
    if (!/^[a-f0-9]{64}$/.test(inboxKey)) {
        inboxKey = "";
        statusLine.textContent = "Paste the full 64-character read token from your PC.";
        return;
    }
    return runInbox(async () => {
        await loadCapture();
        if (!activeProfile || inboxField("connectInbox").hidden !== true) return;
        activeProfile.inbox = inboxField("rememberInbox").checked ? {token:inboxKey,auto:false} : undefined;
        if (await save() === false) statusLine.textContent = "Connected for this session. Could not save the connection.";
    });
};

async function finishCapture(add) {
    if (!capture || !getSession() || currentCurrency !== "₩") return;
    const id = capture.id;
    if (add && !data.some(row => row.id === id)) {
        const row = validateTransaction({id, source:capture.source, name:inboxField("inboxName").value.trim(),
            amount:Number(inboxField("inboxAmount").value), date:inboxField("inboxDate").value,
            category:inboxField("inboxCategory").value});
        data.push(row);
        if (await save() === false) {
            data = data.filter(item => item.id !== id);
            statusLine.textContent = "Save failed. Transaction remains in the inbox.";
            return;
        }
        render();
    }
    await inboxRequest("ack",id);
    await loadCapture();
}
reviewForm.onsubmit = event => {
    event.preventDefault();
    runInbox(() => finishCapture(true));
};
inboxField("skipCapture").onclick = () => {
    if (confirm("Discard this capture without adding it?")) runInbox(() => finishCapture(false));
};
