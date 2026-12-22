const inboxField = id => document.getElementById(id);
const phoneDialog = inboxField("phoneInbox");
const statusLine = inboxField("inboxStatus");
const reviewForm = inboxField("reviewInbox");
let inboxKey = "", capture = null, inboxBusy = false;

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
    phoneDialog.querySelectorAll("button").forEach(btn => btn.disabled = true);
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
        reviewForm.hidden = true;
        inboxField("connectInbox").hidden = false;
        inboxKey = "";
    } finally {
        inboxBusy = false;
        phoneDialog.querySelectorAll("button").forEach(btn => btn.disabled = false);
    }
}

async function loadCapture() {
    reviewForm.hidden = true;
    statusLine.textContent = "Checking inbox…";
    const {items} = await inboxRequest("list");
    if (!Array.isArray(items)) throw new Error();
    inboxField("connectInbox").hidden = true;
    capture = items[0];
    if (!capture) {
        statusLine.textContent = "Inbox empty. Reopen to refresh.";
        return;
    }
    const {source,merchant,amount,date,category,id} = capture;
    if (data.some(row => row.id === id)) {
        await inboxRequest("ack",id);
        return loadCapture();
    }
    const possible = data.some(row => row.date === date && row.amount === amount);
    statusLine.textContent = source + (possible ? " · Possible duplicate. Check existing entries." : " · Check the amount and category.");
    inboxField("inboxName").value = merchant || source;
    inboxField("inboxAmount").value = amount;
    inboxField("inboxDate").value = date;
    inboxField("inboxCategory").value = category;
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
    return runInbox(loadCapture);
};

async function finishCapture(add) {
    if (!capture || !getSession() || currentCurrency !== "₩") return;
    const id = capture.id;
    if (add && !data.some(row => row.id === id)) {
        const row = validateTransaction({id, name:inboxField("inboxName").value.trim(),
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
