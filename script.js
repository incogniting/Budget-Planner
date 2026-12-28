// ════════════════════════════════════════════
//  LANGUAGE SYSTEM  (Priority 1)
// ════════════════════════════════════════════
const LANG = {
    en: {
        home:"Home",about:"About",contact:"Contact",font:"Font",logout:"⏻ Logout",welcome:"Welcome",
        signIn:"Sign in to your account",login:"Login",register:"Register",
        username:"Username",password:"Password",confirmPassword:"Confirm Password",
        enterUsername:"Enter your username",enterPassword:"Enter your password",
        chooseUsername:"Choose a username",choosePassword:"Choose a password",
        repeatPassword:"Repeat your password",createAccount:"Create Account",
        aboutDev:"About the Developer",
        errBothEmpty:"Please enter your username and password.",
        errNoUser:"Please enter your username.",errNoPass:"Please enter your password.",
        errUserNotFound:"Username not found.",errWrongPass:"Incorrect password.",
        errFillAll:"Please fill in all fields.",
        errUserFormat:"Use a name in any language. Spaces, numbers and . _ @ - are welcome.",
        errPassFormat:"Use at least 12 characters. Spaces are welcome.",
        errPassMatch:"Passwords do not match.",errUserTaken:"Username already taken.",
        errLocked:"Too many attempts. Try again in",errLockedSec:"seconds.",
        income:"Income",expenses:"Expenses",bills:"Bills",savings:"Savings",debt:"Debt",
        amountLeft:"Amount Left",availableToSpend:"Available to spend",overBudget:"Over budget",
        monthlyBreakdown:"Monthly Breakdown",spendingDistribution:"Spending Distribution",
        monthlyComparison:"vs Last Month",thisMonth:"This Month",lastMonth:"Last Month",
        noData:"No data",
        addEntry:"Add Entry",itemName:"Item Name",amount:"Amount",
        category:"Category",date:"Date",addItem:"+ Add Item",egSalary:"e.g. Salary, Rent…",
        recurring:"Recurring",
        filterByMonth:"Filter by month:",apply:"Apply",clear:"Clear",showing:"Showing",
        name:"Name",actions:"Actions",
        noIncome:"No income entries yet",noExpenses:"No expense entries yet",
        noBills:"No bills yet",noSavings:"No savings entries yet",noDebt:"No debt entries yet",
        editEntry:"Edit Entry",saveChanges:"Save Changes",cancel:"Cancel",
        deleteEntry:"Delete Entry?",cannotUndo:"This cannot be undone.",yesDelete:"Yes, Delete",
        errEnterName:"Please enter a name.",errValidAmount:"Please enter a valid amount greater than 0.",
        errDuplicate:"already exists in",errThisMonth:"this month.",
        errNameEmpty:"Name cannot be empty.",errValidAmount2:"Enter a valid amount greater than 0.",
        toastAdded:"Entry added ✓",toastSaved:"Changes saved ✓",toastDeleted:"Entry deleted",
        toastExported:"Data exported ✓",toastImported:"Data imported ✓",
        toastGoalSaved:"Goal saved ✓",toastSettingsSaved:"Settings saved ✓",toastLangSaved:"Language updated ✓",
        searchPlaceholder:"Search entries…",
        exportCSV:"Export CSV",exportJSON:"Export JSON",importData:"Import",settings:"Settings",
        settingsTitle:"Settings",language:"Language",currency:"Currency",
        theme:"Theme",dark:"Dark",light:"Light",
        budgetGoals:"Monthly Budget Goals (optional)",
        goalIncome:"Income Goal",goalExpenses:"Expenses Goal",goalBills:"Bills Goal",
        goalSavings:"Savings Goal",goalDebt:"Debt Goal",
        savingsGoalsTitle:"Savings Goals",addGoal:"+ Add Goal",
        goalName:"Goal Name",goalTarget:"Target Amount",goalCurrent:"Saved So Far",
        saveSettings:"Save Settings",close:"Close",noGoals:"No savings goals yet.",
        insightsTitle:"Quick Insights",savingsRate:"Savings Rate",
        biggestExpense:"Biggest Expense",daysLeft:"Days Left in Month",avgDaily:"Avg Daily Spend",
        applyRecurring:"Apply Recurring",
        footerText:"BudgetPlanner · Data saved locally in your browser",
        items:"items",item:"item",
    },
    ko: {
        home:"홈",about:"소개",contact:"연락처",font:"폰트",logout:"⏻ 로그아웃",welcome:"환영합니다",
        signIn:"계정에 로그인하세요",login:"로그인",register:"회원가입",
        username:"사용자 이름",password:"비밀번호",confirmPassword:"비밀번호 확인",
        enterUsername:"사용자 이름 입력",enterPassword:"비밀번호 입력",
        chooseUsername:"사용자 이름 선택",choosePassword:"비밀번호 선택",
        repeatPassword:"비밀번호 반복 입력",createAccount:"계정 만들기",
        aboutDev:"개발자 소개",
        errBothEmpty:"사용자 이름과 비밀번호를 입력하세요.",
        errNoUser:"사용자 이름을 입력하세요.",errNoPass:"비밀번호를 입력하세요.",
        errUserNotFound:"사용자 이름을 찾을 수 없습니다.",errWrongPass:"비밀번호가 올바르지 않습니다.",
        errFillAll:"모든 항목을 입력하세요.",
        errUserFormat:"모든 언어의 이름, 숫자, 공백 및 . _ @ - 기호를 사용할 수 있습니다.",
        errPassFormat:"비밀번호는 12자 이상으로 입력하세요. 공백도 사용할 수 있습니다.",
        errPassMatch:"비밀번호가 일치하지 않습니다.",errUserTaken:"이미 사용 중인 사용자 이름입니다.",
        errLocked:"시도 횟수 초과. 다시 시도하세요:",errLockedSec:"초 후.",
        income:"수입",expenses:"지출",bills:"청구서",savings:"저축",debt:"부채",
        amountLeft:"남은 금액",availableToSpend:"사용 가능한 금액",overBudget:"예산 초과",
        monthlyBreakdown:"월별 내역",spendingDistribution:"지출 분포",
        monthlyComparison:"지난달 대비",thisMonth:"이번 달",lastMonth:"지난달",
        noData:"데이터 없음",
        addEntry:"항목 추가",itemName:"항목 이름",amount:"금액",
        category:"카테고리",date:"날짜",addItem:"+ 항목 추가",egSalary:"예: 급여, 임대료…",
        recurring:"반복",
        filterByMonth:"월별 필터:",apply:"적용",clear:"지우기",showing:"표시 중",
        name:"이름",actions:"작업",
        noIncome:"아직 수입 항목이 없습니다",noExpenses:"아직 지출 항목이 없습니다",
        noBills:"아직 청구서가 없습니다",noSavings:"아직 저축 항목이 없습니다",noDebt:"아직 부채 항목이 없습니다",
        editEntry:"항목 수정",saveChanges:"변경사항 저장",cancel:"취소",
        deleteEntry:"항목 삭제?",cannotUndo:"이 작업은 취소할 수 없습니다.",yesDelete:"예, 삭제",
        errEnterName:"이름을 입력하세요.",errValidAmount:"0보다 큰 유효한 금액을 입력하세요.",
        errDuplicate:"이미 존재합니다",errThisMonth:"이번 달.",
        errNameEmpty:"이름을 비울 수 없습니다.",errValidAmount2:"0보다 큰 유효한 금액을 입력하세요.",
        toastAdded:"항목이 추가되었습니다 ✓",toastSaved:"변경사항이 저장되었습니다 ✓",
        toastDeleted:"항목이 삭제되었습니다",toastExported:"데이터 내보내기 완료 ✓",
        toastImported:"데이터 가져오기 완료 ✓",toastGoalSaved:"목표가 저장되었습니다 ✓",
        toastSettingsSaved:"설정이 저장되었습니다 ✓",toastLangSaved:"언어가 업데이트되었습니다 ✓",
        searchPlaceholder:"항목 검색…",
        exportCSV:"CSV 내보내기",exportJSON:"JSON 내보내기",importData:"가져오기",settings:"설정",
        settingsTitle:"설정",language:"언어",currency:"통화",
        theme:"테마",dark:"다크",light:"라이트",
        budgetGoals:"월별 예산 목표 (선택사항)",
        goalIncome:"수입 목표",goalExpenses:"지출 목표",goalBills:"청구서 목표",
        goalSavings:"저축 목표",goalDebt:"부채 목표",
        savingsGoalsTitle:"저축 목표",addGoal:"+ 목표 추가",
        goalName:"목표 이름",goalTarget:"목표 금액",goalCurrent:"현재 저축액",
        saveSettings:"설정 저장",close:"닫기",noGoals:"아직 저축 목표가 없습니다.",
        insightsTitle:"빠른 분석",savingsRate:"저축률",
        biggestExpense:"최대 지출",daysLeft:"이번 달 남은 일수",avgDaily:"일평균 지출",
        applyRecurring:"반복 항목 적용",
        footerText:"예산 플래너 · 데이터는 브라우저에 로컬로 저장됩니다",
        items:"개 항목",item:"개 항목",
    }
};

let currentLang     = localStorage.getItem("bp_lang") || "en";
let currentTheme    = localStorage.getItem("bp_theme") || "dark";
let currentCurrency = localStorage.getItem("bp_currency") || "₩";

function t(key) { return (LANG[currentLang]?.[key]) || LANG.en[key] || key; }

function updateCurrencySymbols() {
    // Fix #1: Update all 6 summary box currency labels dynamically
    ["curIncome","curExpenses","curBills","curSavings","curDebt","curLeft"].forEach(id=>{
        const el=document.getElementById(id); if(el) el.textContent=currentCurrency;
    });
    // Fix #3: Update Amount label in add form
    const lbl=document.getElementById("lblFAmount"); if(lbl) lbl.textContent=t("amount")+" ("+currentCurrency+")";
    const elbl=document.getElementById("lblEAmount"); if(elbl) elbl.textContent=t("amount")+" ("+currentCurrency+")";
}

function applyLanguage() {
    hidePasswords();
    document.getElementById("passwordHint").textContent = t("errPassFormat");
    const s = (id, txt) => { const el=document.getElementById(id); if(el) el.textContent=txt; };
    const p = (id, txt) => { const el=document.getElementById(id); if(el) el.placeholder=txt; };
    // Nav
    s("navHome",t("home")); s("navAbout",t("about")); s("navContact",t("contact")); s("navFont",t("font")); s("btnLogout",t("logout"));
    // Login
    s("authSub",t("signIn")); s("tabLogin",t("login")); s("tabRegister",t("register"));
    s("lblLoginUser",t("username")); s("lblLoginPass",t("password"));
    p("loginUser",t("enterUsername")); p("loginPass",t("enterPassword")); s("btnLogin",t("login"));
    s("lblRegUser",t("username")); s("lblRegPass",t("password")); s("lblRegPass2",t("confirmPassword"));
    p("regUser",t("chooseUsername")); p("regPass",t("choosePassword")); p("regPass2",t("repeatPassword"));
    s("btnRegister",t("createAccount")); s("authLinkAbout",t("aboutDev")); s("authLinkContact",t("contact"));
    // Dashboard boxes
    s("lblIncome",t("income")); s("lblExpenses",t("expenses")); s("lblBills",t("bills"));
    s("lblSavings",t("savings")); s("lblDebt",t("debt")); s("lblLeft",t("amountLeft"));
    // Charts
    s("chartTitle1",t("monthlyBreakdown")); s("chartTitle2",t("spendingDistribution")); s("chartTitle3",t("monthlyComparison"));
    s("insightsTitle",t("insightsTitle"));
    // Form
    s("formTitle",t("addEntry")); s("lblFName",t("itemName")); s("lblFAmount",t("amount")+" ("+currentCurrency+")");
    s("lblFCategory",t("category")); s("lblFDate",t("date")); s("btnAddItem",t("addItem"));
    s("lblFRecurring",t("recurring")); p("fName",t("egSalary"));
    // Category options
    const ko=currentLang==="ko";
    s("bankLabel",ko?"은행 / 카드":"Bank or card");
    s("travelLabel",ko?"여행 · 지출 포함":"Travel · included in expenses");
    s("refundLabel",ko?"환불 · 지출에서 차감":"Refunds · deducted");
    s("transferLabel",ko?"이체 · 합계 제외":"Transfers · excluded from totals");
    document.querySelectorAll(".bank-label").forEach(el=>el.textContent=ko?"은행 / 카드":"Bank or card");
    for (const id of ["bankFilter","fBank","eBank"]) {
        const sel=document.getElementById(id), old=sel.value;
        sel.innerHTML=(id==="bankFilter" ? '<option value="all">'+(ko?"전체":"All accounts")+'</option>' : '')+
            (id==="bankFilter"?reportBanks():["",...visibleBanks()]).map(v=>'<option value="'+v+'">'+((id==="bankFilter"?reportBankName(v):institution(v)) || (ko?"미지정":"Unassigned"))+'</option>').join("");
        sel.value=old;
    }
    ["fCategory","eCategory","inboxCategory"].forEach(id => {
        const sel=document.getElementById(id); if(!sel) return;
        const cur=sel.value;
        sel.innerHTML=["Income","Expenses","Bills","Savings","Debt"].map((v,i)=>`<option value="${v}">${t(["income","expenses","bills","savings","debt"][i])}</option>`).join("");
        sel.innerHTML+=["Travel","Refund","Transfer"].map((v,i)=>`<option value="${v}">${ko?["여행","환불","이체"][i]:v}</option>`).join("");
        if(id==="inboxCategory"){
            for(const [parent,children] of Object.entries(categoryGroups())){
                const group=document.createElement("optgroup");
                group.label=sel.querySelector('[value="'+parent+'"]').text;
                for(const [key] of children)group.append(new Option(expenseLabel(key),key));
                sel.append(group);
            }
            sel.value=cur;
        }else{
            const sub=document.getElementById(id[0]+"Sub");
            sub.previousElementSibling.textContent=ko?"하위 분류":"Subcategory";
            sel.onchange=()=>chooseExpense(id[0],sel.value);
            chooseExpense(id[0],sub.value||cur||"Expenses");
        }
    });
    // Filter
    s("lblFilter",t("filterByMonth")); s("btnFilter",t("apply")); s("btnClearFilter",t("clear"));
    // Table headers
    document.querySelectorAll(".th-name").forEach(el=>el.textContent=t("name"));
    document.querySelectorAll(".th-amount").forEach(el=>el.textContent=t("amount"));
    document.querySelectorAll(".th-date").forEach(el=>el.textContent=t("date"));
    document.querySelectorAll(".th-actions").forEach(el=>el.textContent=t("actions"));
    // Empty states
    s("incomeEmpty",t("noIncome")); s("expensesEmpty",t("noExpenses")); s("billsEmpty",t("noBills"));
    s("savingsEmpty",t("noSavings")); s("debtEmpty",t("noDebt"));
    // Table headings
    s("thIncome",t("income")); s("thExpenses",t("expenses")); s("thBills",t("bills"));
    s("thSavings",t("savings")); s("thDebt",t("debt"));
    // Edit modal
    s("editModalTitle",t("editEntry")); s("lblEName",t("itemName")); s("lblEAmount",t("amount")+" ("+currentCurrency+")");
    s("lblECategory",t("category")); s("lblEDate",t("date"));
    s("btnSaveEdit",t("saveChanges")); s("btnCancelEdit",t("cancel"));
    // Delete modal
    s("delModalTitle",t("deleteEntry")); s("delModalDesc",t("cannotUndo"));
    s("btnConfirmDel",t("yesDelete")); s("btnCancelDel",t("cancel"));
    // Toolbar
    s("btnExportCSV",t("exportCSV")); s("btnExportJSON",t("exportJSON"));
    s("btnImport",t("importData")); s("btnSettings",t("settings")); s("btnApplyRecurring",t("applyRecurring"));
    p("searchInput",t("searchPlaceholder"));
    // Settings
    s("settingsTitle",t("settingsTitle")); s("lblSettingsLang",t("language"));
    s("lblSettingsCurrency",t("currency")); s("lblSettingsTheme",t("theme"));
    s("lblDark",t("dark")); s("lblLight",t("light")); s("lblBudgetGoals",t("budgetGoals"));
    s("lblGoalIncome",t("goalIncome")); s("lblGoalExpenses",t("goalExpenses"));
    s("lblGoalBills",t("goalBills")); s("lblGoalSavings",t("goalSavings")); s("lblGoalDebt",t("goalDebt"));
    s("lblSavingsGoalsTitle",t("savingsGoalsTitle")); s("btnAddSavingsGoal",t("addGoal"));
    s("btnSaveSettings",t("saveSettings")); s("btnCloseSettings",t("close"));
    // Savings goal placeholders
    p("newGoalName",t("goalName")); p("newGoalTarget",t("goalTarget")); p("newGoalCurrent",t("goalCurrent"));
    // Footers
    document.querySelectorAll(".footer-text").forEach(el=>el.textContent=t("footerText"));
    // Contact page labels no longer in Budget.html (moved to contact.html)
    // Lang toggle
    const lb=document.getElementById("langToggle"); if(lb) lb.textContent=currentLang==="en"?"한국어":"English";
    // Theme toggle
    const tb=document.getElementById("themeToggle"); if(tb) tb.textContent=currentTheme==="dark"?"☀":"☾";
    // Fix #1 & #3: Update currency symbols and amount labels
    updateCurrencySymbols();
}

// ── THEME ──
function applyTheme(theme) {
    currentTheme = theme;
    localStorage.setItem("bp_theme", theme);
    document.body.classList.toggle("light-mode", theme === "light");
    const tb=document.getElementById("themeToggle"); if(tb) tb.textContent=theme==="dark"?"☀":"☾";
}
function toggleTheme() { applyTheme(currentTheme==="dark"?"light":"dark"); save(); }

function toggleLanguage() {
    currentLang = currentLang==="en"?"ko":"en";
    localStorage.setItem("bp_lang", currentLang);
    applyLanguage(); render(); save();
    showToast(t("toastLangSaved"));
}

// ════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════
async function hashPassword(pass, salt = crypto.randomUUID()) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(pass), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({
        name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 600000
    }, key, 256);
    return "v2:" + salt + ":" + btoa(String.fromCharCode(...new Uint8Array(bits)));
}

async function legacyDigest(pass) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pass));
    return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
}

function getUsers()   { try { return JSON.parse(localStorage.getItem("bp_users")||"{}"); } catch(e) { return {}; } }
function saveUsers(u) { localStorage.setItem("bp_users", JSON.stringify(u)); }
localStorage.removeItem("bp_session");
let unlocking = false;
async function unlock(user, pass, err, recover=false) {
    if (unlocking || activeProfile) return;
    unlocking = true;
    try {
        const credential=typeof cloudCredential==="function" ? await cloudCredential(user,pass) : null;
        const remote=recover ? (await vaultRequest(credential,{action:"read"})).record : null;
        if(recover && !remote) throw Error();
        const verifier=recover ? await hashPassword(pass) : null;
        await openProfile(user, pass,remote);
        if(recover) {
            saveUsers({...getUsers(),[user]:verifier});
            loginAttempts=0;
            localStorage.removeItem("bp_login_attempts");
        }
        if(credential) startCloud(activeProfile,credential);
        for (const id of ["loginPass","regPass","regPass2"]) document.getElementById(id).value="";
        showApp(user);
    } catch (error) {
        if(recover){
            loginAttempts++;checkLock(err);
            showAuthErr(err,error.status===429?"Wait one minute before trying again.":error.status===401?
                "Check login details or enable cloud sync in Safari under Profile.":"Could not restore the profile. Check connection and storage.");
            return;
        }
        showAuthErr(err,"Unable to open encrypted storage. Check available space and use HTTPS or localhost.");
    } finally { unlocking = false; }
}

let loginAttempts=parseInt(localStorage.getItem("bp_login_attempts")||"0"), lockUntil=parseInt(localStorage.getItem("bp_lock_until")||"0");

function switchTab(tab) {
    hidePasswords();
    document.getElementById("loginForm").style.display    = tab==="login"?"block":"none";
    document.getElementById("registerForm").style.display = tab==="register"?"block":"none";
    document.getElementById("tabLogin").classList.toggle("active", tab==="login");
    document.getElementById("tabRegister").classList.toggle("active", tab==="register");
}

async function login() {
    hidePasswords();
    const user=document.getElementById("loginUser").value.trim().normalize("NFC");
    const pass=document.getElementById("loginPass").value;
    const err=document.getElementById("loginErr");
    err.style.display="none";
    if (Date.now()<lockUntil) { const s=Math.ceil((lockUntil-Date.now())/1000); showAuthErr(err,`${t("errLocked")} ${s} ${t("errLockedSec")}`); return; }
    if (!user&&!pass) { showAuthErr(err,t("errBothEmpty")); return; }
    if (!user)        { showAuthErr(err,t("errNoUser")); return; }
    if (!pass)        { showAuthErr(err,t("errNoPass")); return; }
    const users=getUsers();
    if (!Object.hasOwn(users,user)) {
        if(typeof cloudCredential==="function" && user!=="__proto__") return unlock(user,pass,err,true);
        loginAttempts++; checkLock(err); showAuthErr(err,t("errUserNotFound")); return;
    }
    const stored = users[user];
    const legacy = typeof stored === "string" && /^[a-f0-9]{64}$/.test(stored);
    const match = legacy ? stored === await legacyDigest(pass)
        : typeof stored === "string" && stored.startsWith("v2:") &&
          stored === await hashPassword(pass, stored.split(":")[1]);
    if (!match) { loginAttempts++; checkLock(err); showAuthErr(err,t("errWrongPass")); return; }
    if (legacy) { users[user] = await hashPassword(pass); saveUsers(users); }
    loginAttempts=0; lockUntil=0;
    localStorage.removeItem("bp_login_attempts");
    localStorage.removeItem("bp_lock_until");
    await unlock(user, pass, err);
}

function checkLock(err) {
    localStorage.setItem("bp_login_attempts", loginAttempts);
    if (loginAttempts>=5) {
        lockUntil=Date.now()+30000; loginAttempts=0;
        localStorage.setItem("bp_lock_until", lockUntil);
        localStorage.setItem("bp_login_attempts", "0");
        let secs=30;
        const iv=setInterval(()=>{
            secs--;
            if (secs<=0) { clearInterval(iv); err.style.display="none"; return; }
            err.textContent=`${t("errLocked")} ${secs} ${t("errLockedSec")}`; err.style.display="block";
        },1000);
    }
}

async function register() {
    hidePasswords();
    const user=document.getElementById("regUser").value.trim().normalize("NFC");
    const pass=document.getElementById("regPass").value;
    const pass2=document.getElementById("regPass2").value;
    const err=document.getElementById("registerErr");
    err.style.display="none";
    const errs=[];
    if (!user||!pass) { showAuthErr(err,t("errFillAll")); return; }
    if (!/^[\p{L}\p{M}\p{N} ._@-]+$/u.test(user) || !/[\p{L}\p{N}]/u.test(user) ||
        user.endsWith("_debtPayments") || user === "__proto__") errs.push(t("errUserFormat"));
    if (Array.from(pass).length < 12 || !pass.trim()) errs.push(t("errPassFormat"));
    if (pass!==pass2) errs.push(t("errPassMatch"));
    if (errs.length) { showAuthErr(err,errs.join(" ")); return; }
    const users=getUsers();
    if (Object.hasOwn(users,user)) { showAuthErr(err,t("errUserTaken")); return; }
    users[user]=await hashPassword(pass);
    saveUsers(users);
    await unlock(user, pass, err);
}

async function logout() {
    activeProfile = null;
    document.body.hidden = true;
    await writes;
    location.reload();
}

let sessionTimer;
function resetSessionTimer() {
    clearTimeout(sessionTimer);
    if (!getSession()) return;
    sessionTimer=setTimeout(()=>{ if(getSession()){ showToast("Session expired. Please log in again.","info"); logout(); } },30*60*1000);
}
document.addEventListener("pointerdown",resetSessionTimer);
document.addEventListener("mousemove",resetSessionTimer);
document.addEventListener("keypress",resetSessionTimer);

function showApp(user) {
    document.getElementById("welcomeMsg").innerHTML=`${t("welcome")}, <span>${esc(user)}</span>`;
    document.getElementById("welcomeMsg").style.display="inline";
    document.getElementById("btnLogout").style.display="inline-flex";
    const locale=currentLang==="ko"?"ko-KR":"en-US";
    document.getElementById("monthLabel").textContent=new Date().toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    document.getElementById("fDate").value=today();
    if (typeof startDashboard==="function") startDashboard();
    render(); renderSavingsGoals();

    showPage("dashboard"); resetSessionTimer(); checkStorageUsage();
    if (typeof startInbox === "function") startInbox();
}



function showAuthErr(el,msg) {
    el.textContent=msg; el.style.display="block";
    setTimeout(()=>{ if(el.textContent===msg) el.style.display="none"; },5000);
}

// ════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════
let data=[], editingId=null, pendingDeleteId=null, currentFilter=null;
let debtPayments={};
let payDebtTargetId=null;
let budgetGoals={Income:0,Expenses:0,Bills:0,Savings:0,Debt:0};
let savingsGoalsList=[];

const saveSettings = save;

// ════════════════════════════════════════════
//  TOAST NOTIFICATIONS
// ════════════════════════════════════════════
function showToast(msg,type="success") {
    if(typeof logNotice==="function" && getSession()) logNotice(msg);
    const c=document.getElementById("toastContainer");
    const t=document.createElement("div");
    t.className=`toast toast-${type}`; t.textContent=msg;
    c.querySelectorAll(".toast-success").forEach(el=>el.remove());
    c.appendChild(t);
    setTimeout(()=>t.classList.add("toast-show"),10);
    setTimeout(()=>{ t.classList.remove("toast-show"); setTimeout(()=>t.remove(),400); },3000);
}

// ════════════════════════════════════════════
//  EXPORT / IMPORT
// ════════════════════════════════════════════
function csvName(value) {
    const name = String(value).replace(/[\r\n]/g, " ");
    const prefix = /^\s*[=+@-]/.test(name) ? "'" : "";
    return '"' + prefix + name.replace(/"/g, '""') + '"';
}


function validateTransaction({
    id,
    name,
    amount,
    category,
    subcategory,
    date,
    recurring = false,
    billingDay,
    source = "",
    metadata
}) {
    if (
        typeof id !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
        id in Object.prototype ||
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 500 ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        ![
            "Income", "Expenses", "Bills",
            "Savings", "Debt", "Travel",
            "Refund", "Transfer"
        ].includes(category) ||
        !(bankNames().includes(source) ||
            source === "SOL Global") ||
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        new Date(date).toISOString().slice(0,10) !== date ||
        typeof recurring !== "boolean"
    ) {
        throw Error("Invalid transaction");
    }

    if (
        billingDay !== undefined &&
        (
            !Number.isInteger(billingDay) ||
            billingDay < 1 ||
            billingDay > 31
        )
    ) {
        throw Error("Invalid billing day");
    }

    const row = {
        id,
        name,
        amount,
        category,
        date,
        recurring,
        billingDay,
        source
    };

    if (parentCategory(subcategory)===category) row.subcategory=subcategory;
    if (metadata !== undefined) {
        row.metadata = validateTransactionMetadata(metadata, true);
    }

    return row;
}

function validateTransactionMetadata(input, allowMissingAmount = false) {
    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        input.schemaVersion !== 2 ||
        input.currency !== "KRW" ||
        typeof input.eventId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(input.eventId)
    ) {
        throw Error("Invalid transaction metadata");
    }

    const optionalText = (value, limit = 200) => {
        if (value === null || value === undefined) {
            return null;
        }

        if (
            typeof value !== "string" ||
            value.length > limit
        ) {
            throw Error("Invalid metadata text");
        }

        return value.trim() || null;
    };

    const optionalAccount = value => {
        const id = optionalText(value, 80);
        if (id && !isValidMaskedAccountId(id)) throw Error("Unmasked account identifier");
        return id;
    };

    const optionalTime = value => {
        if (value === null || value === undefined) {
            return null;
        }

        if (
            typeof value !== "string" ||
            !Number.isFinite(Date.parse(value))
        ) {
            throw Error("Invalid metadata timestamp");
        }

        return new Date(value).toISOString();
    };

    const enumValue = (value, allowed) => {
        if (!allowed.includes(value)) {
            throw Error("Invalid metadata value");
        }

        return value;
    };

    const validCapturedAmount =
        Number.isSafeInteger(input.amount) &&
        input.amount > 0 &&
        input.amount <= 999999999999;

    if (
        !validCapturedAmount &&
        !(allowMissingAmount && input.amount == null)
    ) {
        throw Error("Invalid captured amount");
    }

    return {
        schemaVersion: 2,
        eventId: input.eventId,
        source: optionalText(input.source, 80),
        accountId: optionalAccount(input.accountId),
        amount: input.amount ?? null,
        currency: "KRW",

        direction: enumValue(input.direction, [
            "incoming",
            "outgoing",
            "unknown"
        ]),

        kind: enumValue(input.kind, [
            "deposit",
            "withdrawal",
            "payment",
            "refund",
            "transfer",
            "topup",
            "travel",
            "unknown"
        ]),

        merchant: optionalText(input.merchant),
        counterparty: optionalText(input.counterparty),
        fromAccount: optionalAccount(input.fromAccount),
        toAccount: optionalAccount(input.toAccount),

        occurredAt: optionalTime(input.occurredAt),
        receivedAt: optionalTime(input.receivedAt),

        timePrecision: optionalText(
            input.timePrecision, 20
        ),

        reference: optionalText(input.reference, 100),
        referenceNamespace: optionalText(
            input.referenceNamespace, 80
        ),

        status: enumValue(input.status, [
            "parsed",
            "review"
        ]),

        reviewReasons: Array.isArray(input.reviewReasons)
            ? [...new Set(
                input.reviewReasons
                    .filter(reason =>
                        typeof reason === "string" &&
                        reason.length <= 100
                    )
                    .slice(0, 20)
            )]
            : []
    };
}

function institution(v){
    return ({"Shinhan":"Shinhan Bank","SOL Global":"Shinhan Bank","KB":"KB Kookmin","Wallet":"Apple Wallet"})[v]||v;
}
function categoryGroups(){
    return {
        Expenses:[["Groceries","Groceries","식료품"],["Food","Food & dining","외식"],["Shopping","Shopping","쇼핑"],["Health","Health","건강"],["Other","Other expenses","기타 지출"]],
        Bills:[["Rent","Rent","월세"],["Electricity","Electricity","전기"],["Gas","Gas","가스"],["Phone","Phone","통신비"],["Subscriptions","Subscriptions","구독"],["Insurance","Insurance","보험"],["OtherBills","Other bills","기타 청구서"]],
        Travel:[["Bus","Bus","버스"],["Subway","Subway","지하철"],["Taxi","Taxi","택시"],["Train","Train","기차"],["Flights","Flights","항공"],["Lodging","Lodging","숙박"],["OtherTravel","Other travel","기타 여행"]]
    };
}
function parentCategory(key){
    return Object.entries(categoryGroups()).find(([,children])=>children.some(row=>row[0]===key))?.[0];
}
function expenseLabel(key){
    if(key==="Travel")return currentLang==="ko"?"교통·여행":"Travel";
    return Object.values(categoryGroups()).flat().find(row=>row[0]===key)?.[currentLang==="ko"?2:1]||"";
}
function chooseExpense(prefix,value){
    const cat=document.getElementById(prefix+"Category");
    const sub=document.getElementById(prefix+"Sub");
    const parent=parentCategory(value);
    cat.value=parent||value;
    const choices=categoryGroups()[cat.value]||[];
    sub.replaceChildren(new Option(currentLang==="ko"?"일반":"General",""),...choices.map(([key])=>new Option(expenseLabel(key),key)));
    sub.value=parent?value:"";
    sub.parentElement.hidden=!choices.length;
}
function readCategory(prefix){
    const category=document.getElementById(prefix+"Category").value;
    const child=document.getElementById(prefix+"Sub").value;
    return {category,subcategory:parentCategory(child)===category?child:undefined};
}
function bankGroup(row){
    const source=bankOf(row);
    return source==="Shinhan Card"?"Shinhan":source;
}
function reportBanks(){return visibleBanks().filter(v=>v!=="Shinhan Card")}
function reportBankName(v){return v==="Shinhan"?"Shinhan":institution(v)}
function visibleBanks(){
    return ["Shinhan","Shinhan Card","KB","Hyundai Card","T-money"];
}
// Keep legacy sources valid for imports and saved transactions.
function bankNames() {
    return [
        "",
        "Shinhan",
        "Shinhan Card",
        "KB",
        "Hyundai Card",
        "T-money",
        "Wallet",
        "KakaoTalk",
        "Cash",
        "Other"
    ];
}
function bankOf(item){
    const source=item.source ?? (/^[a-f0-9]{64}$/.test(item.id) && (bankNames().includes(item.name) || item.name==="SOL Global") ? item.name : "");
    return source==="SOL Global"?"Shinhan":source;
}
function budgetRows(rows){
    return rows.filter(row=>row.category!=="Transfer").map(row=>{
        if(!["Travel","Refund"].includes(row.category)) return row;
        return {...row,tag:row.category,category:"Expenses",amount:row.category==="Refund"?-row.amount:row.amount};
    });
}

function exportCSV() {
    if (!data.length) { showToast("No data to export.","error"); return; }
    const rows=data.map(i=>[csvName(i.name),i.amount,i.subcategory?i.category+"/"+i.subcategory:i.category,i.date,bankOf(i)].join(","));
    downloadFile(["Name,Amount,Category,Date,Bank",...rows].join("\n"),"budget-export.csv","text/csv");
    showToast(t("toastExported"));
}
function exportJSON() {
    if (!activeProfile) return;

    if (!confirm(
        "This readable JSON backup includes financial " +
        "records, account mappings and reconciliation " +
        "history. Store it somewhere private."
    )) {
        return;
    }

    try {
        const backup = createBackupV2();

        const date = new Date()
            .toISOString()
            .slice(0, 10);

        downloadFile(
            JSON.stringify(backup, null, 2),
            "budget-backup-v2-" + date + ".json",
            "application/json"
        );

        showToast(t("toastExported"));

    } catch (error) {
        showToast(
            "Backup failed: " + error.message,
            "error"
        );
    }
}

async function restoreBudgetBackup(imported) {
    if (!activeProfile) {
        throw Error("No active profile");
    }

    const profile = activeProfile;
    const state = parseBackupV2(imported);

    const warning = imported.version === 1
        ? "\n\nThis older backup does not contain " +
          "reconciliation history or account mappings."
        : "";

    if (!confirm(
        "Replace transactions, payments, settings, " +
        "account mappings and reconciliation history?" +
        warning +
        "\n\nExport your current backup first."
    )) {
        return false;
    }

    const previous = JSON.parse(
        JSON.stringify(createBackupV2())
    );

    try {
        restoreState(state);

        profile.reconciliation =
            state.reconciliation;

        if (await save() === false) {
            throw Error("Backup could not be saved");
        }

    } catch (error) {
        if (activeProfile === profile) {
            restoreState(previous);

            profile.reconciliation =
                previous.reconciliation;
        }

        throw error;
    }

    if (activeProfile !== profile) {
        return false;
    }

    render();
    renderSavingsGoals();

    showToast(t("toastImported"));

    return true;
}

function downloadFile(content,filename,type) {
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([content],{type}));
    a.download=filename; a.click(); URL.revokeObjectURL(a.href);
}
function importData() {
    const input=document.createElement("input");
    input.type="file"; input.accept=".json,.csv";
    input.onchange=e=>{
        const file=e.target.files[0]; if (!file) return;
        const reader=new FileReader();
        reader.onload=async ev=>{
            try {
                let imported;
                if (file.name.endsWith(".json")) {
                    imported=JSON.parse(ev.target.result);
                } else {
                    const [header,...lines]=ev.target.result.trim().split("\n");
                    imported=lines.map(line=>{
                        const fields=line.split(",");
                        const source=header.trim().endsWith(",Bank")?fields.pop().trim():"";
                        const [amount,category,date]=fields.splice(-3);
                        const name=fields.join(",");
                        return {id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),
                                name:name.replace(/^"|"$/g,"").replace(/""/g,'"'),
                                amount:Number(amount),category:category.trim().split("/")[0],subcategory:category.trim().split("/")[1],date:date.trim(),source};
                    });
                }
                if (!Array.isArray(imported)) {
                    await restoreBudgetBackup(imported);
                    return;
                }
                const ids=new Set(data.map(i=>i.id));
                const rows = imported.map(validateTransaction);
                for (const row of rows) {
                    if (ids.has(row.id)) continue;
                    ids.add(row.id);
                    data.push(row);
                }
                save(); render(); showToast(t("toastImported"));
            } catch(err) { showToast("Import failed: invalid file.","error"); }
        };
        reader.readAsText(file);
    };
    input.click();
}

// ════════════════════════════════════════════
//  ADD / EDIT / DELETE
// ════════════════════════════════════════════
function addItem() {
    const name=document.getElementById("fName").value.trim();
    const rawAmt=parseFloat(document.getElementById("fAmount").value);
    const amount=roundAmt(rawAmt);
    const {category,subcategory}=readCategory("f");
    const date=document.getElementById("fDate").value||today();
    const recurring=document.getElementById("fRecurring").checked;
    const errEl=document.getElementById("formErr");
    errEl.style.display="none";
    if (!name) { showErr(errEl,t("errEnterName")); return; }
    if (!Number.isFinite(amount)||amount<=0) { showErr(errEl,t("errValidAmount")); return; }
    const source=document.getElementById("fBank").value;
    const dup=data.find(i=>bankOf(i)===source&&i.name.toLowerCase()===name.toLowerCase()&&i.category===category&&i.date===date&&i.amount===amount);
    if (dup) { showErr(errEl,`"${name}" ${t("errDuplicate")} ${category} ${t("errThisMonth")}`); return; }
    data.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,amount,category,subcategory,date,recurring,source});
    save(); render();
    document.getElementById("fName").value=""; document.getElementById("fAmount").value="";
    document.getElementById("fDate").value=today(); document.getElementById("fRecurring").checked=false;
    document.getElementById("entryDialog").close();
    showToast(t("toastAdded"));
}

function deleteItem(id) { pendingDeleteId=String(id); document.getElementById("deleteModal").classList.add("open"); }
async function confirmDelete() {
    if (pendingDeleteId === null || pendingDeleteId === undefined) {
        return;
    }

    const id = String(pendingDeleteId);
    const profile = activeProfile;

    if (!profile) return;

    const row = data.find(
        item => String(item.id) === id
    );

    if (!row) return;

    const linked = getReconciliation().events.some(
        event =>
            String(event.transactionId) === id ||
            event.note === "Refund of " + id
    );

    if (linked || row.metadata?.eventId) {
        alert(
            "This transaction contains linked notification evidence. " +
            "Deletion is blocked until safe transaction removal is available."
        );

        return;
    }

    const previousData = [...data];

    const previousPayments = JSON.parse(
        JSON.stringify(debtPayments)
    );

    try {
        delete debtPayments[id];

        data = data.filter(
            item => String(item.id) !== id
        );

        if (await save() === false) {
            throw Error("Transaction deletion could not be saved.");
        }

    } catch (error) {
        if (activeProfile === profile) {
            data = previousData;
            debtPayments = previousPayments;
            render();
            alert(error.message);
        }

        return;
    }

    if (activeProfile !== profile) return;

    pendingDeleteId = null;

    render();
    closeDel();

    showToast(t("toastDeleted"), "info");
}
function closeDel() { document.getElementById("deleteModal").classList.remove("open"); }

function openEdit(id) {
    const item=data.find(i=>String(i.id)===String(id)); if (!item) return;
    editingId=String(id);
    document.getElementById("payRow").hidden=item.category!=="Debt";
    const editBank=document.getElementById("eBank");
    editBank.value=visibleBanks().includes(bankOf(item))?bankOf(item):"";
    document.getElementById("eName").value=item.name; document.getElementById("eAmount").value=item.amount;
    chooseExpense("e",item.subcategory||item.category); document.getElementById("eDate").value=(item.date||"").slice(0,10);
    document.getElementById("editErr").style.display="none";
    document.getElementById("editModal").classList.add("open");
    trapFocus("editModal");
}
function saveEdit() {
    const name=document.getElementById("eName").value.trim();
    const amount=roundAmt(parseFloat(document.getElementById("eAmount").value));
    const {category,subcategory}=readCategory("e");
    const date=document.getElementById("eDate").value||today();
    const errEl=document.getElementById("editErr");
    errEl.style.display="none";
    if (!name) { showErr(errEl,t("errNameEmpty")); return; }
    if (!Number.isFinite(amount)||amount<=0) { showErr(errEl,t("errValidAmount2")); return; }
    const idx=data.findIndex(i=>String(i.id)===String(editingId));
    if (idx !== -1) {
        const item = data[idx];
        if (debtPayments[item.id]?.length && category !== "Debt") {
            showErr(errEl,"Remove payments before changing the debt category."); return;
        }
        if (date !== item.date) delete item.billingDay;
        data[idx]={...item,name,amount,category,subcategory,date,source:document.getElementById("eBank").value||(!visibleBanks().includes(bankOf(item))?item.source:"")}; save(); render();
    }
    closeEdit(); showToast(t("toastSaved"));
}
function closeEdit() { document.getElementById("editModal").classList.remove("open"); editingId=null; }

// ════ PAY DEBT ════
function openPayDebt(id) {
    const item=data.find(i=>String(i.id)===String(id)); if (!item) return;
    payDebtTargetId=String(id);
    const paid=(debtPayments[id]||[]).reduce((s,p)=>s+p.amount,0);
    document.getElementById("payDebtTitle").textContent=`Pay: ${item.name}`;
    document.getElementById("payDebtRemaining").textContent=`${currentCurrency}${fmt(Math.max(0,item.amount-paid))} remaining`;
    document.getElementById("payDebtAmount").value="";
    document.getElementById("payDebtDate").value=today();
    document.getElementById("payDebtNote").value="";
    document.getElementById("payDebtErr").style.display="none";
    renderPayDebtHistory(id,item.amount);
    document.getElementById("payDebtModal").classList.add("open");
}
function renderPayDebtHistory(id,original) {
    const payments=debtPayments[id]||[];
    const el=document.getElementById("payDebtHistory");
    if (!payments.length) { el.innerHTML=`<div class="pay-hist-empty">No payments yet</div>`; return; }
    el.innerHTML=payments.slice().reverse().map(p=>`
        <div class="pay-hist-row">
            <span class="pay-hist-date">${fmtDate(p.date)}</span>
            <span class="pay-hist-amt">${currentCurrency}${fmt(p.amount)}</span>
            <span class="pay-hist-note">${esc(p.note||"")}</span>
            <button class="btn-del pay-hist-del" data-debt="${esc(id)}" data-payment="${esc(p.id)}" onclick="deletePayment(this.dataset.debt,this.dataset.payment)">✕</button>
        </div>`).join("");
}
function savePayDebt() {
    const amount=roundAmt(parseFloat(document.getElementById("payDebtAmount").value));
    const date=document.getElementById("payDebtDate").value||today();
    const note=document.getElementById("payDebtNote").value.trim();
    const errEl=document.getElementById("payDebtErr"); errEl.style.display="none";
    if (!Number.isFinite(amount)||amount<=0) { showErr(errEl,"Enter a valid payment amount."); return; }
    const item=data.find(i=>String(i.id)===String(payDebtTargetId)); if (!item) return;
    const paid=(debtPayments[payDebtTargetId]||[]).reduce((s,p)=>s+p.amount,0);
    const remaining=Math.max(0,item.amount-paid);
    if (amount>remaining) { showErr(errEl,`Payment exceeds remaining balance (${currentCurrency}${fmt(remaining)}).`); return; }
    if (!debtPayments[payDebtTargetId]) debtPayments[payDebtTargetId]=[];
    debtPayments[payDebtTargetId].push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),amount,date,note});
    save(); render();
    const newRemaining=Math.max(0,item.amount-paid-amount);
    document.getElementById("payDebtRemaining").textContent=`${currentCurrency}${fmt(newRemaining)} remaining`;
    document.getElementById("payDebtAmount").value=""; document.getElementById("payDebtNote").value="";
    renderPayDebtHistory(payDebtTargetId,item.amount);
    showToast(`Payment of ${currentCurrency}${fmt(amount)} recorded!`);
    if (newRemaining===0) { showToast("🎉 Debt fully paid off!","success"); setTimeout(closePayDebt,1200); }
}
function deletePayment(debtId,payId) {
    if (!debtPayments[debtId]) return;
    debtPayments[debtId]=debtPayments[debtId].filter(p=>String(p.id)!==String(payId));
    save(); render();
    const item=data.find(i=>String(i.id)===String(debtId));
    if (item) { const paid=(debtPayments[debtId]||[]).reduce((s,p)=>s+p.amount,0); document.getElementById("payDebtRemaining").textContent=`${currentCurrency}${fmt(Math.max(0,item.amount-paid))} remaining`; renderPayDebtHistory(debtId,item.amount); }
}
function closePayDebt() { document.getElementById("payDebtModal").classList.remove("open"); payDebtTargetId=null; }

// ════════════════════════════════════════════
//  SEARCH & FILTER & SORT
// ════════════════════════════════════════════
// Civil dates stay unchanged. A report is keyed by the month in which it starts.
function monthShift(month,offset){
    const d=new Date(month+"-01T12:00:00");
    d.setMonth(d.getMonth()+offset);
    return String(d.getFullYear()).padStart(4,"0")+"-"+String(d.getMonth()+1).padStart(2,"0");
}
function reportMonth(date){
    return +date.slice(8,10)<cycleDay ? monthShift(date.slice(0,7),-1) : date.slice(0,7);
}
function reportStart(month){return month+"-"+String(cycleDay).padStart(2,"0")}
function reportEnd(month){
    return cycleDay===1 ? month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate()
        : monthShift(month,1)+"-"+String(cycleDay-1).padStart(2,"0");
}
function matchesReport(date){
    if(typeof sectionName==="undefined"||sectionName!=="analytics")return !currentFilter||reportMonth(date)===currentFilter;
    return !analyticsPeriod()||analyticsKey(date)===analyticsPeriod();
}
function render() {
    const bank=document.getElementById("bankFilter").value;
    const account=bank==="all"?data:data.filter(row=>bankGroup(row)===bank);
    let display=account.filter(i=>matchesReport(i.date));
    for(const group of ["Travel","Refund"]){
        const sum=display.filter(i=>i.category===group).reduce((n,i)=>n+i.amount,0);
        document.getElementById(group.toLowerCase()+"Total").textContent=currentCurrency+fmt(sum);
    }
    const records=display;
    display=budgetRows(display);

    const cats=["Income","Expenses","Bills","Savings","Debt"];
    const totals={Income:0,Expenses:0,Bills:0,Savings:0,Debt:0};
    const counts={Income:0,Expenses:0,Bills:0,Savings:0,Debt:0};
    display.forEach(i=>{ totals[i.category]+=i.amount; counts[i.category]++; });
    document.getElementById("incomeTotal").textContent=fmt(totals.Income);
    document.getElementById("expensesTotal").textContent=fmt(totals.Expenses);
    document.getElementById("billsTotal").textContent=fmt(totals.Bills);
    document.getElementById("savingsTotal").textContent=fmt(totals.Savings);
    const debtRemaining=display.filter(i=>i.category==="Debt").reduce((s,i)=>{
        const paid=(debtPayments[i.id]||[]).reduce((a,p)=>a+p.amount,0);
        return s+Math.max(0,i.amount-paid);
    },0);
    document.getElementById("debtTotal").textContent=fmt(debtRemaining);
    document.getElementById("incomeCount").textContent=cnt(counts.Income);
    document.getElementById("expensesCount").textContent=cnt(counts.Expenses);
    document.getElementById("billsCount").textContent=cnt(counts.Bills);
    document.getElementById("savingsCount").textContent=cnt(counts.Savings);
    document.getElementById("debtCount").textContent=cnt(counts.Debt);

    const repayments=account.flatMap(item=>item.category==="Debt"?(debtPayments[item.id]||[]).filter(p=>matchesReport(p.date)):[]);
    const debtPaid=repayments.reduce((n,p)=>n+p.amount,0);
    const left=totals.Income-(totals.Expenses+totals.Bills+totals.Savings+debtPaid);
    document.getElementById("amountLeft").textContent=fmt(Math.abs(left));
    if(typeof paintDashboard==="function") paintDashboard(records,totals,left,repayments);
    const box=document.getElementById("leftBox");
    if (left<0) { box.className="box b-left neg"; document.getElementById("leftIcon").textContent="✕"; document.getElementById("leftLabel").textContent=t("overBudget"); }
    else         { box.className="box b-left pos"; document.getElementById("leftIcon").textContent="✓"; document.getElementById("leftLabel").textContent=t("availableToSpend"); }

    // Budget goal bars on summary boxes
    cats.forEach(cat=>{
        const ind=document.getElementById("goal_"+cat.toLowerCase()); if (!ind) return;
        const goal=budgetGoals[cat];
        if (goal>0) {
            const pct=Math.max(0,Math.min(Math.round((totals[cat]/goal)*100),100));
            const color=pct>=100?"#ef4444":pct>=80?"#f97316":"var(--accent)";
            ind.innerHTML=`<div class="goal-bar-track"><div class="goal-bar-fill" style="width:${pct}%;background:${color}"></div></div><span class="goal-pct" style="color:${color}">${pct}%</span>`;
            ind.style.display="block";
        } else { ind.style.display="none"; }
    });

    if(document.getElementById("moreStats")?.hidden)return;
    renderBars(totals, debtPaid); renderDonut({...totals,Expenses:Math.max(0,totals.Expenses)});
    const trends=budgetRows(account);
    renderComparison(trends); renderInsights(totals,trends);
}

// ════════════════════════════════════════════
//  CHARTS
// ════════════════════════════════════════════
function renderBars(totals, debtPaid) {
    const colors={Income:"#22d3a5",Expenses:"#f97316",Bills:"#8b5cf6",Savings:"#3b82f6",Debt:"#ef4444"};
    const catKeys=["income","expenses","bills","savings","debt"];
    const cats=["Income","Expenses","Bills","Savings","Debt"];
    const outgoings=totals.Expenses+totals.Bills+totals.Savings+debtPaid;
    const remaining=Math.max(totals.Income-outgoings,0);
    const overBudget=outgoings>totals.Income&&totals.Income>0;
    const base=Math.max(totals.Income,outgoings,1);
    document.getElementById("barChart").innerHTML=cats.map((cat,i)=>{
        const val=totals[cat];
        const pct=cat==="Income"?(totals.Income>0?(remaining/totals.Income)*100:0):(val/base)*100;
        const color=cat==="Income"?(overBudget?"#ef4444":"#22d3a5"):colors[cat];
        const note=cat==="Income"&&totals.Income>0?(overBudget?t("overBudget"):`${currentCurrency}${fmt(remaining)} ${t("availableToSpend")}`):"";
        return `<div class="bar-item">
            <div class="bar-label">${t(catKeys[i])}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.max(0,Math.min(pct,100))}%;background:${color}"></div></div>
            <div class="bar-val" style="color:${color}">${currentCurrency}${fmt(val)}${note?`<br><span style="font-size:10px;opacity:.8">${note}</span>`:""}</div>
        </div>`;
    }).join("");
}

function renderDonut(totals) {
    const svg=document.getElementById("donutSvg"), legend=document.getElementById("donutLegend");
    const cats=["Expenses","Bills","Savings","Debt"];
    const catKeys=["expenses","bills","savings","debt"];
    const colors=["#f97316","#8b5cf6","#3b82f6","#ef4444"];
    const total=cats.reduce((s,c)=>s+totals[c],0);
    if (total===0) {
        svg.innerHTML=`<circle cx="60" cy="60" r="45" fill="none" stroke="#2a2f45" stroke-width="18"/><text x="60" y="65" text-anchor="middle" font-size="9" fill="#7c829e">${t("noData")}</text>`;
        legend.innerHTML=""; return;
    }
    let off=-90, paths="";
    cats.forEach((c,i)=>{
        if (!totals[c]) return;
        const angle=(totals[c]/total)*360;
        const s=pol(off), e=pol(off+angle);
        paths+=`<path d="M60,60 L${s.x},${s.y} A45,45 0 ${angle>180?1:0},1 ${e.x},${e.y} Z" fill="${colors[i]}" opacity=".9"/>`;
        off+=angle;
    });
    svg.innerHTML=paths+`<circle cx="60" cy="60" r="28" fill="var(--surface)"/>`;
    legend.innerHTML=cats.map((c,i)=>`<div class="leg-item"><span class="leg-dot" style="background:${colors[i]}"></span><span>${t(catKeys[i])}</span></div>`).join("");
}

function renderComparison(rows=budgetRows(data)) {
    const thisM=currentFilter||currentMonthStr();
    const now=new Date(thisM+"-01T12:00:00");
    const prev=new Date(now.getFullYear(),now.getMonth()-1,1);
    const lastM=`${prev.getFullYear()}-${String(prev.getMonth()+1).padStart(2,"0")}`;
    const cats=["Income","Expenses","Bills","Savings","Debt"];
    const catKeys=["income","expenses","bills","savings","debt"];
    const colors={Income:"#22d3a5",Expenses:"#f97316",Bills:"#8b5cf6",Savings:"#3b82f6",Debt:"#ef4444"};
    const thisD={}, lastD={};
    cats.forEach(c=>{ thisD[c]=0; lastD[c]=0; });
    rows.forEach(i=>{ if(reportMonth(i.date)===thisM) thisD[i.category]+=i.amount; if(reportMonth(i.date)===lastM) lastD[i.category]+=i.amount; });
    const base=Math.max(...cats.map(c=>Math.max(thisD[c],lastD[c])),1);
    const container=document.getElementById("comparisonChart"); if (!container) return;
    container.innerHTML=cats.map((cat,i)=>{
        const tP=Math.max(0,Math.round((thisD[cat]/base)*100)), lP=Math.max(0,Math.round((lastD[cat]/base)*100));
        const diff=thisD[cat]-lastD[cat];
        const dc=cat==="Income"?(diff>=0?"#22d3a5":"#ef4444"):(diff<=0?"#22d3a5":"#ef4444");
        const arrow=diff>0?"↑":diff<0?"↓":"–";
        return `<div class="comp-row">
            <div class="comp-label">${t(catKeys[i])}</div>
            <div class="comp-bars">
                <div class="comp-bar-wrap"><div class="comp-bar-track"><div class="comp-bar-fill" style="width:${tP}%;background:${colors[cat]}"></div></div><span class="comp-val">${currentCurrency}${fmt(thisD[cat])}</span></div>
                <div class="comp-bar-wrap"><div class="comp-bar-track"><div class="comp-bar-fill" style="width:${lP}%;background:${colors[cat]};opacity:0.35"></div></div><span class="comp-val muted">${currentCurrency}${fmt(lastD[cat])}</span></div>
            </div>
            <span class="comp-diff" style="color:${dc}">${arrow} ${currentCurrency}${fmt(Math.abs(diff))}</span>
        </div>`;
    }).join("");
    const leg=document.getElementById("compLegend");
    if (leg) leg.innerHTML=`<span class="comp-leg-dot" style="background:var(--accent)"></span>${thisM}&nbsp;&nbsp;<span class="comp-leg-dot" style="background:var(--accent);opacity:0.35"></span>${lastM}`;
}

function renderInsights(totals,rows=budgetRows(data)) {
    const now=new Date();
    const month=currentMonthStr();
    const selected=new Date((currentFilter||month)+"-01T12:00:00");
    const daysInMonth=new Date(selected.getFullYear(),selected.getMonth()+1,0).getDate();
    const elapsed=currentFilter===month?now.getDate():currentFilter && currentFilter<month?daysInMonth:0;
    const daysLeft=currentFilter?daysInMonth-elapsed:"–";
    const totalSpend=totals.Expenses+totals.Bills;
    const avgDaily=elapsed?totalSpend/elapsed:0;
    const savRate=totals.Income>0?Math.round((totals.Savings/totals.Income)*100):0;
    const savColor=savRate>=20?"#22d3a5":savRate>=10?"#f97316":"#ef4444";
    const thisM=currentFilter;
    const biggest=rows.filter(i=>i.category==="Expenses"&&i.amount>0&&(!thisM||reportMonth(i.date)===thisM)).sort((a,b)=>b.amount-a.amount)[0];
    const s=(id,h)=>{ const el=document.getElementById(id); if(el) el.innerHTML=h; };
    s("insightSavRate",`<span style="color:${savColor};font-size:22px;font-weight:700">${savRate}%</span>`);
    s("insightBiggest",biggest?`<span style="font-size:13px;font-weight:600">${esc(biggest.name)}<br><span style="color:var(--muted)">${currentCurrency}${fmt(biggest.amount)}</span></span>`:`<span style="color:var(--muted);font-size:13px">–</span>`);
    s("insightDaysLeft",`<span style="font-size:22px;font-weight:700">${daysLeft}</span>`);
    s("insightAvgDaily",`<span style="font-size:16px;font-weight:700">${elapsed?currentCurrency+fmt(Math.round(avgDaily)):"–"}</span>`);
}

function pol(deg) { const r=deg*Math.PI/180; return {x:60+45*Math.cos(r),y:60+45*Math.sin(r)}; }

// ════════════════════════════════════════════
//  SETTINGS MODAL
// ════════════════════════════════════════════
// ════════════════════════════════════════════
//  FONT SYSTEM
// ════════════════════════════════════════════
const FONTS = [
    { label:"Default",  head:"'Syne', sans-serif",             body:"'DM Sans', sans-serif" },
    { label:"01",       head:"'Space Grotesk', sans-serif",    body:"'Inter', sans-serif" },
    { label:"02",       head:"'Raleway', sans-serif",          body:"'Outfit', sans-serif" },
    { label:"03",       head:"'Geist Mono', monospace",        body:"'Geist', sans-serif" },
    { label:"04",       head:"'Sora', sans-serif",    body:"'Plus Jakarta Sans', sans-serif" },
    { label:"05",       head:"'Quicksand', sans-serif",        body:"'Nunito', sans-serif" },
];
let currentFont = parseInt(localStorage.getItem("bp_font") || "0");

function applyFont(idx) {
    currentFont = idx;
    const f = FONTS[idx];
    // Set CSS variables for use in stylesheets
    document.documentElement.style.setProperty("--font-head", f.head);
    document.documentElement.style.setProperty("--font-body", f.body);
    document.body.style.fontFamily = f.body;
    localStorage.setItem("bp_font", idx);
}

let selectedFont;
function selectFont(card, idx) {
    document.querySelectorAll(".font-card").forEach(c => c.classList.remove("active"));
    card.classList.add("active");
    selectedFont = idx;
}

function syncFontPicker() {
    document.querySelectorAll(".font-card").forEach(c => {
        c.classList.toggle("active", parseInt(c.dataset.font) === currentFont);
    });
}

// Apply saved font on page load
applyFont(currentFont);

function openSettings() {
    selectedFont = currentFont;
    const picker=document.getElementById("cycleDay");
    document.getElementById("cycleLabel").textContent=currentLang==="ko"?"급여일 (선택)":"Payday (optional)";
    picker.replaceChildren(...Array.from({length:28},(_,i)=>new Option(
        i===0 ? (currentLang==="ko"?"사용 안 함 · 매월 1일부터":"Off · Calendar month") :
        (currentLang==="ko"?"매월 "+(i+1)+"일":"Day "+(i+1)+" of each month"),i+1)));
    picker.value=cycleDay;
    ["Income","Expenses","Bills","Savings","Debt"].forEach(c=>{
        const el=document.getElementById("goal_input_"+c.toLowerCase()); if(el) el.value=budgetGoals[c]||"";
    });
    document.getElementById("settingsCurrency").value=currentCurrency;
    document.getElementById("settingsLang").value=currentLang;
    document.getElementById("settingsThemeDark").checked=currentTheme==="dark";
    document.getElementById("settingsThemeLight").checked=currentTheme==="light";
    renderSavingsGoals();
    syncFontPicker();
    document.getElementById("settingsModal").classList.add("open");
    trapFocus("settingsModal");
}
function closeSettings() { document.getElementById("settingsModal").classList.remove("open"); }

async function saveSettingsModal() {
    const currency=document.getElementById("settingsCurrency").value;
    const lang=document.getElementById("settingsLang").value;
    const theme=document.getElementById("settingsThemeDark").checked?"dark":"light";
    const goals={...budgetGoals};
    let goalsChanged=false;
    for(const category of ["Income","Expenses","Bills","Savings","Debt"]){
        const input=document.getElementById("goal_input_"+category.toLowerCase());
        if(!input) continue;
        const amount=Number(input.value)||0;
        if(amount!==(budgetGoals[category]??0)){
            goals[category]=amount;
            goalsChanged=true;
        }
    }
    const day=validStartDay(Number(document.getElementById("cycleDay").value));
    if(day===cycleDay && !goalsChanged && currency===currentCurrency && lang===currentLang &&
        theme===currentTheme && selectedFont===currentFont){
        closeSettings();
        return;
    }
    if(day!==cycleDay){cycleDay=day;currentFilter=reportMonth(today());document.getElementById("historyDate").value="";}
    budgetGoals=goals;
    if(currency!==currentCurrency){
        currentCurrency=currency;
        localStorage.setItem("bp_currency",currency);
    }
    if(lang!==currentLang){
        currentLang=lang;
        localStorage.setItem("bp_lang",lang);
        applyLanguage();
    }
    if(theme!==currentTheme) applyTheme(theme);
    if(selectedFont!==currentFont) applyFont(selectedFont);
    const saved=saveSettings();
    render(); updateCurrencySymbols(); closeSettings();
    if(await saved!==false) showToast(t("toastSettingsSaved"));
}

// ════════════════════════════════════════════
//  SAVINGS GOALS
// ════════════════════════════════════════════
function renderSavingsGoals() {
    const container=document.getElementById("savingsGoalsList"); if (!container) return;
    if (!savingsGoalsList.length) { container.innerHTML=`<p class="no-goals-msg">${t("noGoals")}</p>`; return; }
    container.innerHTML=savingsGoalsList.map((g,i)=>{
        const pct=g.target>0?Math.min(Math.round((g.current/g.target)*100),100):0;
        const color=pct>=100?"#22d3a5":pct>=60?"#3b82f6":"#8b5cf6";
        return `<div class="sgoal-item">
            <div class="sgoal-top"><span class="sgoal-name">${esc(g.name)}</span><button class="sgoal-del" onclick="deleteSavingsGoal(${i})">✕</button></div>
            <div class="sgoal-amounts">${currentCurrency}${fmt(g.current)} / ${currentCurrency}${fmt(g.target)}</div>
            <div class="skill-bar" style="margin-top:8px"><div class="skill-fill" style="width:${pct}%;background:${color};transition:width 1s ease"></div></div>
            <div class="sgoal-pct" style="color:${color}">${pct}%${pct>=100?" 🎉":""}</div>
        </div>`;
    }).join("");
}
function addSavingsGoal() {
    const name=document.getElementById("newGoalName").value.trim();
    const target=parseFloat(document.getElementById("newGoalTarget").value);
    const current=parseFloat(document.getElementById("newGoalCurrent").value)||0;
    if (!name||isNaN(target)||target<=0) { showToast("Please enter a goal name and target amount.","error"); return; }
    savingsGoalsList.push({name,target,current}); saveSettings();
    document.getElementById("newGoalName").value=""; document.getElementById("newGoalTarget").value=""; document.getElementById("newGoalCurrent").value="";
    renderSavingsGoals(); showToast(t("toastGoalSaved"));
}
function deleteSavingsGoal(i) { savingsGoalsList.splice(i,1); saveSettings(); renderSavingsGoals(); }

// ════════════════════════════════════════════
//  RECURRING ENTRIES
// ════════════════════════════════════════════
function applyRecurring() {
    if(!confirm(currentLang==="ko"?"이번 달 반복 항목을 추가할까요?":"Add all missing recurring entries for this month?")) return;
    const added = carryForward(currentMonthStr());
    // Fix #12: Visual feedback pulse on button
    const btn=document.getElementById("btnApplyRecurring");
    if(btn){ btn.classList.add("btn-recurring-pulse"); setTimeout(()=>btn.classList.remove("btn-recurring-pulse"),600); }
    if (added>0) { save(); render(); showToast(`${added} recurring ${added===1?t("item"):t("items")} added.`); }
    else showToast("Recurring entries are already up to date.");
}

// ════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════
function fmt(n)  { return Number(n).toLocaleString(currentLang==="ko"?"ko-KR":"en-US"); }
function cnt(n)  { return `${n} ${n!==1?t("items"):t("item")}`; }
function today() { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function esc(s)  { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function fmtDate(d) { if(!d) return "—"; return new Date(d+"T00:00:00").toLocaleDateString(currentLang==="ko"?"ko-KR":"en-GB",{day:"2-digit",month:"short",year:"numeric"}); }
function showErr(el,msg) { el.textContent=msg; el.style.display="block"; setTimeout(()=>el.style.display="none",4000); }
// Fix #16: Shared month string helper eliminates duplication
function currentMonthStr() { const now=new Date(); return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`; }
// Fix #13: Round amount to 2 decimal places
function roundAmt(v) { return Math.round(v*100)/100; }
// Fix #11: Logout with confirmation
function logoutConfirm() {
    if(confirm("Are you sure you want to log out? Consider exporting your data first.")) logout();
}
// Fix #4: Storage usage warning check
function checkStorageUsage() {
    try {
        let total=0;
        for(let k in localStorage) { if(Object.prototype.hasOwnProperty.call(localStorage,k)) total+=localStorage[k].length+k.length; }
        const pct=(total/5242880)*100; // 5MB in chars
        const warn=document.getElementById("storageWarning");
        if(warn) warn.style.display=pct>80?"block":"none";
    } catch(e) {}
}

// ════════════════════════════════════════════
//  MODAL BACKDROPS + FOCUS TRAP + ESCAPE KEY
// ════════════════════════════════════════════
["editModal","deleteModal","settingsModal"].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.addEventListener("click",e=>{ if(e.target===el){ closeEdit(); closeDel(); closeSettings(); }});
});

// Fix #9: Escape key closes modals
document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
        if(document.getElementById("editModal")?.classList.contains("open")) closeEdit();
        if(document.getElementById("deleteModal")?.classList.contains("open")) closeDel();
        if(document.getElementById("settingsModal")?.classList.contains("open")) closeSettings();
    }
});

// Fix #9: Focus trap for open modals
function trapFocus(modalId) {
    const modal=document.getElementById(modalId);
    if(!modal) return;
    const focusable=modal.querySelectorAll('button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const first=focusable[0], last=focusable[focusable.length-1];
    modal.addEventListener("keydown",function trap(e){
        if(e.key!=="Tab") return;
        if(e.shiftKey){ if(document.activeElement===first){ e.preventDefault(); last.focus(); } }
        else { if(document.activeElement===last){ e.preventDefault(); first.focus(); } }
        if(!modal.classList.contains("open")) modal.removeEventListener("keydown",trap);
    });
    if(first) first.focus();
}

// ════════════════════════════════════════════
//  PAGE NAVIGATION
// ════════════════════════════════════════════
const ALL_PAGES=["loginPage","dashboardPage"];
function hideAll() { ALL_PAGES.forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display="none"; }); }
function setNavActive(id) {
    ["navHome","navAbout","navContact","navFont"].forEach(n=>{ const el=document.getElementById(n); if(el) el.classList.remove("active"); });
    if(id) { const el=document.getElementById(id); if(el) el.classList.add("active"); }
}
function showPage(page) {
    hideAll();
    if(page==="dashboard") { document.getElementById("dashboardPage").style.display="block"; setNavActive("navHome"); }
}
function showPublicPage(page) {
    if(page==="login") { hideAll(); document.getElementById("loginPage").style.display="flex"; setNavActive("navHome"); if(window.startCanvas) window.startCanvas(); }
    else if(page==="about")   { window.location.href="about.html"; }
    else if(page==="contact") { window.location.href="contact.html"; }
}
function goHome() { getSession()?showPage("dashboard"):showPublicPage("login"); }

// ════════════════════════════════════════════
//  PASSWORD TOGGLE
// ════════════════════════════════════════════
const maskedInputs = new WeakMap();
function setPasswordVisibility(btn, visible) {
    const id = btn.getAttribute("aria-controls");
    const input = document.getElementById(id);
    if ((input.type === "text") !== visible) {
        // Keep the native password control for autofill. Reveal using a fresh
        // text control so a retained secure renderer cannot keep painting dots.
        const focused = document.activeElement === input;
        const start = input.selectionStart, end = input.selectionEnd;
        const next = visible ? document.createElement("input") : maskedInputs.get(btn);
        if (visible) {
            maskedInputs.set(btn, input);
            next.type = "text";
            next.id = id;
            next.autocomplete = "off";
            next.autocapitalize = "none";
            next.spellcheck = false;
            next.setAttribute("autocorrect","off");
            next.placeholder = input.placeholder;
            next.setAttribute("aria-label", input.placeholder);
            if (id === "loginPass") next.onkeydown = event => {
                if (event.key === "Enter" && !event.isComposing) login();
            };
        } else {
            maskedInputs.delete(btn);
        }
        next.value = input.value;
        input.replaceWith(next);
        input.value = "";
        if (focused) {
            next.focus({preventScroll:true});
            next.setSelectionRange(start, end);
        }
    }
    const action = currentLang === "ko" ? (visible ? "숨기기" : "보기") : (visible ? "Hide" : "Show");
    btn.setAttribute("aria-pressed", String(visible));
    btn.setAttribute("aria-label", currentLang === "ko" ? "비밀번호 " + action : action + " password");
}

for(const [id,next] of [["regUser","regPass"],["regPass","regPass2"],["regPass2",null]]){
    document.getElementById(id).onkeydown=event=>{
        if(event.key!=="Enter"||event.isComposing)return;
        event.preventDefault();
        if(next)document.getElementById(next).focus();
        else register();
    };
}

function hidePasswords() {
    document.querySelectorAll(".eye-btn").forEach(btn => setPasswordVisibility(btn, false));
}

document.querySelectorAll(".eye-btn").forEach(btn => {
    const toggle = () => setPasswordVisibility(btn, btn.getAttribute("aria-pressed") !== "true");
    // Handle the tap before the keyboard can close and move the button.
    // Cancelling touchend also suppresses the synthesized mouse click.
    btn.addEventListener("touchend", event => {
        if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1) return;
        const {clientX, clientY} = event.changedTouches[0];
        if (!btn.contains(document.elementFromPoint(clientX, clientY))) return;
        event.preventDefault();
        toggle();
    }, {passive:false});
    btn.addEventListener("mousedown", event => {
        if (document.activeElement?.id === btn.getAttribute("aria-controls")) event.preventDefault();
    });
    btn.addEventListener("click", toggle);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) hidePasswords(); });

// ════════════════════════════════════════════
//  ANIMATED BACKGROUND CANVAS
// ════════════════════════════════════════════
(function(){
    const canvas=document.getElementById("bgCanvas"), ctx=canvas.getContext("2d");
    let W,H,particles=[],animId=null;
    function resize(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight;}
    function Particle(){this.reset=function(){this.x=Math.random()*W;this.y=Math.random()*H;this.r=Math.random()*1.8+0.3;this.vx=(Math.random()-0.5)*0.35;this.vy=(Math.random()-0.5)*0.35;this.alpha=Math.random()*0.5+0.1;this.color=Math.random()>0.6?"34,211,165":"139,92,246";};this.reset();}
    function init(){resize();particles=Array.from({length:90},()=>new Particle());}
    function draw(){
        if(document.getElementById("loginPage").style.display==="none"){animId=null;return;}
        ctx.clearRect(0,0,W,H);
        ctx.strokeStyle="rgba(34,211,165,0.04)";ctx.lineWidth=1;
        const g=60;
        for(let x=0;x<W;x+=g){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
        for(let y=0;y<H;y+=g){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
        for(let i=0;i<particles.length;i++){for(let j=i+1;j<particles.length;j++){const dx=particles[i].x-particles[j].x,dy=particles[i].y-particles[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<120){ctx.beginPath();ctx.strokeStyle=`rgba(34,211,165,${0.08*(1-d/120)})`;ctx.lineWidth=0.5;ctx.moveTo(particles[i].x,particles[i].y);ctx.lineTo(particles[j].x,particles[j].y);ctx.stroke();}}}
        particles.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(${p.color},${p.alpha})`;ctx.fill();p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;});
        animId=requestAnimationFrame(draw);
    }
    window.startCanvas=function(){if(!animId){resize();draw();}};
    window.addEventListener("resize",()=>{if(animId)resize();});
    init();draw();
})();

// ════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════
applyTheme(currentTheme);
applyLanguage();
showPublicPage("login");


