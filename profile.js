// Profile keys stay in memory. Serialize writes so an older save cannot finish last.
let activeProfile = null;
let pendingWrites = 0;
let writes = Promise.resolve();
const getSession = () => activeProfile?.user;
const encode = value => new TextEncoder().encode(value);
const base64 = bytes => Array.from(bytes).reduce((out, b, i) =>
    i % 24576 ? out : out + btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))), "");
const decode = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));

async function openProfile(user, password, remote=null) {
    const storage = "bp_vault_" + user;
    const record = remote || JSON.parse(localStorage.getItem(storage) || "null");
    const salt = record ? record.salt : crypto.randomUUID();
    const material = await crypto.subtle.importKey("raw", encode(password), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({
        name:"PBKDF2", hash:"SHA-256", iterations:600000, salt:encode("budget-v1/" + user + "/" + salt)
    }, material, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
    const profile = {user, storage, key, salt, cloud:remote ? remote.iv : record?.cloud};
    const legacy = ["budgetData_"+user, "budgetData_"+user+"_debtPayments", "bp_settings_"+user];
    let state;
    if (record) {
        const bytes = await crypto.subtle.decrypt({name:"AES-GCM", iv:decode(record.iv)}, key, decode(record.body));
        state = JSON.parse(new TextDecoder().decode(bytes));
    } else {
        const [transactions, payments, settings] = legacy.map(k => JSON.parse(localStorage.getItem(k) ?? "null"));
        state = {transactions:transactions ?? [], payments:payments ?? {}, settings:settings ?? {}};
        await persist(profile, JSON.stringify(state));
    }
    if(remote){
        if(localStorage.getItem(storage) || legacy.some(k=>localStorage.getItem(k))) throw Error("Local records exist");
        localStorage.setItem(storage,JSON.stringify({...remote,cloud:remote.iv}));
    } else legacy.forEach(k => localStorage.removeItem(k));
    restoreState(state);
    profile.inbox = state.inbox;
    profile.receiver = state.receiver;
    activeProfile = profile;
}

async function persist(profile, json) {
    const {storage,key,salt}=profile;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const bytes = await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, encode(json));
    localStorage.setItem(storage, JSON.stringify({salt, iv:base64(iv), body:base64(new Uint8Array(bytes)),cloud:profile.cloud}));
    if(profile.cloud && typeof scheduleCloud==="function") scheduleCloud(profile);
}

function snapshot() {
    return {version:1, transactions:data, payments:debtPayments,
        settings:{budgetGoals, savingsGoals:savingsGoalsList, currency:currentCurrency,
            lang:currentLang, theme:currentTheme, font:currentFont}};
}

function restoreState({transactions, payments, settings}) {
    data = transactions;
    debtPayments = payments;
    budgetGoals = settings.budgetGoals ?? {Income:0,Expenses:0,Bills:0,Savings:0,Debt:0};
    savingsGoalsList = settings.savingsGoals ?? [];
    currentCurrency = settings.currency ?? "₩";
    currentLang = settings.lang ?? currentLang;
    applyTheme(settings.theme ?? currentTheme);
    applyFont(settings.font ?? currentFont);
    applyLanguage();
    updateCurrencySymbols();
}

function save() {
    if (!activeProfile) return;
    const profile = activeProfile;
    // Credentials belong only in the encrypted vault, never in exported snapshots.
    const json = JSON.stringify({...snapshot(), inbox:profile.inbox, receiver:profile.receiver});
    pendingWrites++;
    writes = writes.then(() => persist(profile, json)).catch(() => {
        alert("Changes could not be saved. Export a JSON backup before leaving.");
        return false;
    }).finally(() => pendingWrites--);
    return writes;
}
window.addEventListener("beforeunload", event => {
    if (pendingWrites) { event.preventDefault(); event.returnValue = true; }
});

function carryForward(month) {
    const [year, number] = month.split("-").map(Number);
    const last = new Date(year, number, 0).getDate();
    const existing = new Set();
    const series = new Map();
    for (const row of data) {
        const key = JSON.stringify([row.source || "",row.category, row.name.trim().toLowerCase()]);
        const when = row.date.slice(0,7);
        if (when === month) existing.add(key);
        if (!row.recurring || when >= month) continue;
        const prior = series.get(key);
        if (!prior || prior.date < row.date) series.set(key, row);
    }
    let count = 0;
    for (const [key, row] of series) {
        if (existing.has(key)) continue;
        const day = row.billingDay ?? Number(row.date.slice(-2));
        data.push({...row, id:crypto.randomUUID(), billingDay:day,
            date:month + "-" + String(Math.min(day,last)).padStart(2,"0")});
        count++;
    }
    return count;
}

function parseBackup(input) {
    const {version, transactions, payments, settings} = input;
    const check = ok => { if (!ok) throw new Error("Invalid backup"); };
    check(version === 1 && Array.isArray(transactions) && payments && typeof payments === "object" && !Array.isArray(payments));
    const rows = transactions.map(validateTransaction);
    check(new Set(rows.map(row => row.id)).size === rows.length);
    const history = {};
    for (const [id, entries] of Object.entries(payments)) {
        // Older versions retained payments even after deleting their parent debt.
        check(/^[a-zA-Z0-9_-]{1,80}$/.test(id) && !(id in Object.prototype) && Array.isArray(entries));
        history[id] = entries.map(({id, amount, date, note=""}) => {
            validateTransaction({id, amount, date, category:"Debt", name:"payment"});
            check(typeof note === "string");
            return {id, amount, date, note};
        });
    }
    const {budgetGoals, savingsGoals, currency, lang, theme, font} = settings;
    check(["₩","₨","$","€","£","₹","¥"].includes(currency) && ["en","ko"].includes(lang)
        && ["light","dark"].includes(theme) && Number.isInteger(font) && !!FONTS[font]);
    const targets = {};
    for (const cat of ["Income","Expenses","Bills","Savings","Debt"]) {
        check(Number.isFinite(budgetGoals[cat]));
        targets[cat] = budgetGoals[cat];
    }
    const goals = savingsGoals.map(({name, target, current}) => {
        check(typeof name === "string" && Number.isFinite(target) && target > 0 && Number.isFinite(current));
        return {name, target, current};
    });
    return {transactions:rows, payments:history, settings:{budgetGoals:targets, savingsGoals:goals, currency, lang, theme, font}};
}
