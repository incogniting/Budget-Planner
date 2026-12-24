const ui = id => document.getElementById(id);
const icons = {
    left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
    cloud:'M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8H6z',
    controls:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    folder:'M3 5h7l2 3h9v12H3z',
    home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
    analytics:'M5 20v-6m7 6V4m7 16V9',
    history:'M3 12a9 9 0 1 0 9-9 9 9 0 0 0-8 5M3 3v6h6m3-2v6l4 2',
    profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 7 0 0 1 16 0z',
    bank:'M2 9 12 3l10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
    Bills:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h5',
    Savings:'M3 7c0-4 13-4 13 0S3 11 3 7v9c0 2 4 3 6 3m-6-8c0 2 4 3 6 3m7-7v3m5 6a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    down:'m6 9 6 6 6-6',plus:'M12 5v14M5 12h14',
    bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1',
    eye:'M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    Expenses:'M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4',
    Income:'M20 7H4a2 2 0 0 1 0-4h13v4M2 5v14a2 2 0 0 0 2 2h16V7m1 5h-5a2 2 0 0 0 0 4h5z',
    Travel:'M5 18V6q0-3 7-3t7 3v12H5zm0-6h14M8 15h.1M16 15h.1M8 18l-3 3m11-3 3 3',
    Transfer:'M3 7h17l-4-4m5 14H4l4 4',Refund:'M4 10h10a6 6 0 0 1 0 12M9 5l-5 5 5 5',
    Debt:'M3 5h18v14H3zM3 10h18M7 15h4',
    coffee:'M3 8h14v6a7 7 0 0 1-14 0V8m14 1h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2'
};
function glyph(name,extra=""){
    return '<svg aria-hidden="true" viewBox="0 0 24 24" class="glyph"><path d="'+icons[name]+extra+'"/></svg>';
}
const words = {
    notices:["Notifications","알림"],session:["This session","이번 세션"],clearNotices:["Clear","지우기"],
    repeatHelp:["Copy missing monthly entries into this month. No money moves.","이번 달에 빠진 반복 내역만 추가합니다. 실제 결제는 없습니다."],
    backupHelp:["JSON restores your budget. CSV is for spreadsheets. Both files are readable. Store them privately.","JSON은 예산 복원용이고 CSV는 스프레드시트용입니다. 두 파일을 안전하게 보관하세요."],
    backup:["Backups & exports","백업 및 내보내기"],todayMonth:["This month","이번 달"],cancel:["Cancel","취소"],
    home:["Home","홈"],analytics:["Analytics","분석"],history:["History","내역"],profile:["Profile","프로필"],
    add:["Add entry","내역 추가"],balance:["Available balance","사용 가능 금액"],income:["Income","수입"],out:["Expenses","지출"],
    recent:["Recent transactions","최근 내역"],all:["View all →","전체 보기 →"],upcoming:["Upcoming bills","납부 예정"],
    shortcuts:["Shortcuts","바로가기"],bank:["Banks","은행"],Bills:["Bills","청구서"],Savings:["Savings","저축"],
    storage:["Records are saved on this device. Keep a private JSON backup.","이 기기에 기록이 저장됩니다. JSON 백업을 안전하게 보관하세요."],
    logout:["Log out","로그아웃"],payments:["Payments","상환 내역"],remove:["Delete","삭제"],
    empty:["No transactions for this selection.","선택한 내역이 없습니다."],clear:["No upcoming bills","납부 예정 없음"],
    any:["All months","전체 기간"],categories:["All categories","전체 분류"],latest:["Newest first","최신순"],largest:["Largest first","금액순"],
    rent:["Rent","월세"],paid:["Paid","납부 완료"],due:["Due","납부일"],accounts:["All banks","전체 은행"],
    hide:["Hide amounts","금액 숨기기"],show:["Show amounts","금액 보기"]
};
const label = key => words[key][currentLang==="ko"?1:0];
let sectionName="home", privateAmounts=false, rentInfo=null;
const sections=["home","analytics","history","profile"];
const localeCode=()=>currentLang==="ko"?"ko-KR":"en-US";
const cash=n=>privateAmounts?"••••":(n<0?"−":"")+currentCurrency+fmt(Math.abs(roundAmt(n)));
function chooseOptions(select,options){
    const previous=select.value;
    select.replaceChildren(...options.map(([id,text])=>new Option(text,id)));
    if(options.some(([id])=>id===previous))select.value=previous;
}
function startDashboard(){
    document.body.classList.add("signed-in");
    currentFilter=currentMonthStr();
    const name=getSession();
    ui("accountName").textContent=ui("userLine").textContent=name;
    ui("avatar").textContent=ui("initials").textContent=name.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
    ui("primaryNav").innerHTML=sections.map((key,i)=>
        (i===2?'<button id="mobileAdd" onclick="newEntry()">'+glyph("plus")+'</button>':'')+
        '<button data-view="'+key+'">'+glyph(key)+'<span data-label="'+key+'"></span></button>').join("");
    ui("quickLinks").innerHTML=["bank","Bills","Savings"].map(key=>
        '<button data-quick="'+key+'">'+glyph(key)+'<span data-label="'+key+'"></span></button>').join("");
    document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=glyph(el.dataset.icon));
    document.querySelectorAll("[data-view]").forEach(el=>el.onclick=()=>goView(el.dataset.view));
    document.querySelectorAll("[data-quick]").forEach(el=>el.onclick=()=>{
        if(el.dataset.quick==="bank"){
            const filter=ui("bankFilter");
            ui("bankChoices").replaceChildren(...Array.from(filter.options, option=>{
                const button=document.createElement("button");
                button.className="btn-tool";
                button.textContent=option.text;
                button.setAttribute("aria-pressed",String(option.selected));
                button.onclick=()=>{
                    filter.value=option.value;
                    filter.dispatchEvent(new Event("change"));
                    ui("bankDialog").close();
                };
                return button;
            }));
            ui("bankDialog").showModal();
        } else goView("history",el.dataset.quick);
    });
    setupMonths();
    ui("privacy").onclick=()=>{privateAmounts=!privateAmounts;render()};
    ui("searchInput").oninput=ui("historyCategory").onchange=ui("order").onchange=render;
    ui("removeRow").onclick=()=>{const id=editingId;closeEdit();deleteItem(id)};
    ui("payRow").onclick=()=>{const id=editingId;closeEdit();openPayDebt(id)};
    for(const id of ["inboxButton","syncStatus"]) new MutationObserver(updateBadge).observe(ui(id),{childList:true,subtree:true});
    setInterval(updateBadge,60000);
    selectView("home");
}

function selectView(view){
    sectionName=view;
    for(const key of sections)ui(key+"View").hidden=key!==view;
    document.querySelectorAll("[data-view]").forEach(el=>el.setAttribute("aria-current",el.dataset.view===view?"page":"false"));
    document.body.dataset.view=view;
}
function goView(view,category=""){
    selectView(view);
    ui("searchInput").value="";
    ui("historyCategory").value=category;
    render();
    document.querySelector(".workspace").scrollTop=0;
    window.scrollTo({top:0,behavior:"instant"});
}
function newEntry(){
    const filter=ui("historyCategory").value;
    ui("fCategory").value=sectionName==="history" && filter?filter:"Expenses";
    ui("fBank").value=ui("bankFilter").value==="all"?"":ui("bankFilter").value;
    ui("fDate").value=currentFilter && currentFilter!==currentMonthStr()?currentFilter+"-01":today();
    ui("formErr").style.display="none";
    ui("entryDialog").showModal();
    ui("fName").focus();
}
function showRent(rule){
    rentInfo=rule;
    if(getSession())paintBills();
}
function paintBills(){
    const bank=ui("bankFilter").value;
    const month=currentFilter||currentMonthStr();
    const bills=[];
    if(rentInfo && currentCurrency==="₩" && (bank==="all"||bank===rentInfo.bank)){
        const paid=data.some(row=>row.category==="Bills"&&row.date.startsWith(month)&&/\brent\b|월세|방세/i.test(row.name));
        const date=month+"-"+String(rentInfo.day).padStart(2,"0");
        bills.push({name:label("rent"),amount:rentInfo.amount,bank:rentInfo.bank,date,paid});
    }
    for(const row of data){
        if(row.category!=="Bills"||!row.recurring||row.date.slice(0,7)>=month||
            (bank!=="all"&&bankOf(row)!==bank)|| (rentInfo&&/\brent\b|월세|방세/i.test(row.name)))continue;
        const same=x=>x.category==="Bills"&&x.name===row.name&&bankOf(x)===bankOf(row);
        if(data.some(x=>same(x)&&x.date>row.date&&x.date.slice(0,7)<=month))continue;
        const last=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
        bills.push({name:row.name,amount:row.amount,bank:bankOf(row),date:month+"-"+String(Math.min(last,row.billingDay||+row.date.slice(-2))).padStart(2,"0")});
    }
    ui("dueRows").innerHTML=bills.sort((a,b)=>a.date.localeCompare(b.date)).map(b=>
        '<button class="ledgerRow billRow"><i class="bubble Travel">'+glyph("home")+'</i><span><strong>'+esc(b.name)+'</strong><small>'+esc([b.paid?label("paid"):label("due"),shortDate(b.date),b.bank].filter(Boolean).join(" · "))+'</small></span><b>'+esc(cash(b.amount))+'</b></button>').join("")||'<p class="quiet">'+label("clear")+'</p>';
    ui("dueRows").querySelectorAll("button").forEach(el=>el.onclick=()=>goView("history","Bills"));
}
function shortDate(date){
    return new Date(date+"T12:00:00").toLocaleDateString(localeCode(),{month:"short",day:"numeric"});
}
function ledger(id,rows){
    const list=ui(id);
    list.innerHTML=rows.map(row=>{
        const cat=row.category;
        const icon=/coffee|starbucks|카페|커피/i.test(row.name)?"coffee":cat;
        const credit=["Income","Refund"].includes(cat);
        const neutral=["Debt","Transfer"].includes(cat);
        const meta=[shortDate(row.date),bankOf(row)!==row.name?bankOf(row):"",id==="historyRows"?Array.from(ui("fCategory").options).find(o=>o.value===cat)?.textContent:""];
        if(row.recurring)meta.push("↻");
        if(cat==="Debt")meta.push(cash(Math.max(0,row.amount-(debtPayments[row.id]||[]).reduce((n,p)=>n+p.amount,0)))+" "+(currentLang==="ko"?"잔액":"left"));
        return '<button class="ledgerRow"><i class="bubble '+icon+'">'+glyph(icon)+'</i><span><strong>'+esc(row.name)+'</strong><small>'+esc(meta.filter(Boolean).join(" · "))+'</small></span><b class="'+(credit?"positive":"")+'">'+(neutral||privateAmounts?"":credit?"+":"−")+esc(cash(row.amount))+'</b></button>';
    }).join("")||'<p class="quiet">'+label("empty")+'</p>';
    list.querySelectorAll("button").forEach((el,i)=>el.onclick=()=>openEdit(rows[i].id));
}
function plotBalance(rows,repayments){
    const changes=new Map();
    for(const row of [...budgetRows(rows),...repayments]){
        if(row.category==="Debt")continue;
        changes.set(row.date,(changes.get(row.date)||0)+(row.category==="Income"?row.amount:-row.amount));
    }
    let value=0;
    const values=[0,...[...changes.keys()].sort().map(date=>value+=changes.get(date))];
    if(values.length===1)values.push(0);
    const low=Math.min(...values),range=Math.max(...values)-low;
    const points=values.map((v,i)=>[i*400/(values.length-1),range?124-108*(v-low)/range:80]);
    let path="M"+points[0].join(" ");
    points.slice(1).forEach(([x,y],i)=>{
        const [oldX,oldY]=points[i],mid=(x+oldX)/2;
        path+=" C"+mid+" "+oldY+" "+mid+" "+y+" "+x+" "+y;
    });
    ui("sparkline").innerHTML=privateAmounts?"":'<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#46efb2" stop-opacity=".32"/><stop offset="1" stop-color="#46efb2" stop-opacity="0"/></linearGradient></defs><path d="'+path+' L400 140H0Z" fill="url(#fade)"/><path d="'+path+'" stroke="var(--mint)" stroke-width="3" fill="none"/>';
}
function paintDashboard(records,totals,left,repayments){
    if(!getSession())return;
    document.querySelectorAll("[data-label]").forEach(el=>el.textContent=label(el.dataset.label));
    ui("mobileAdd").setAttribute("aria-label",label("add"));
    ui("bankFilter").options[0].textContent=label("accounts");
    ui("bankFilter").setAttribute("aria-label",label("bank"));
    ui("periodTitle").textContent=currentFilter ? new Date(currentFilter+"-01T12:00:00").toLocaleDateString(localeCode(),{month:"long",year:"numeric"}) : label("any");
    const bankButton=ui("quickLinks").querySelector("[data-quick=bank] span");
    if(ui("bankFilter").value!=="all") bankButton.textContent=ui("bankFilter").selectedOptions[0].textContent;
    ui("privacy").setAttribute("aria-pressed",String(privateAmounts));
    ui("privacy").setAttribute("aria-label",privateAmounts?label("show"):label("hide"));
    ui("eye").innerHTML=glyph("eye",privateAmounts?" M3 3L21 21":"");
    ui("net").textContent=cash(left);
    ui("cashIn").textContent=(privateAmounts?"":"+")+cash(totals.Income);
    ui("cashOut").textContent=cash(left-totals.Income);
    updateBadge();
    plotBalance(records,repayments);
    const sorted=[...records].reverse().sort((a,b)=>b.date.localeCompare(a.date));
    ledger("recentRows",sorted.slice(0,4));
    paintBills();
    chooseOptions(ui("historyCategory"),[["",label("categories")],...Array.from(ui("fCategory").options,o=>[o.value,o.text])]);
    chooseOptions(ui("order"),[["latest",label("latest")],["largest",label("largest")]]);
    if(sectionName==="history"){
        const query=ui("searchInput").value.toLowerCase().trim(),cat=ui("historyCategory").value;
        if(ui("order").value==="largest")sorted.sort((a,b)=>b.amount-a.amount);
        ledger("historyRows",sorted.filter(r=>(!cat||r.category===cat)&&(r.name+" "+bankOf(r)).toLowerCase().includes(query)));
    }
}

function setupMonths(){
    const dialog=ui("monthDialog");
    let year;
    function select(month){
        currentFilter=month;
        if(dialog.open) dialog.close();
        render();
    }
    function paintYear(next){
        year=Math.max(1000,Math.min(9999,next));
        ui("yearTitle").textContent=year;
        ui("monthGrid").replaceChildren(...Array.from({length:12},(_,i)=>{
            const key=year+"-"+String(i+1).padStart(2,"0");
            const button=document.createElement("button");
            button.textContent=new Date(year,i,1).toLocaleDateString(localeCode(),{month:"short"});
            button.setAttribute("aria-pressed",String(key===currentFilter));
            button.onclick=()=>select(key);
            return button;
        }));
    }
    ui("yearBack").onclick=()=>paintYear(year-1);
    ui("yearNext").onclick=()=>paintYear(year+1);
    ui("period").onclick=()=>{
        paintYear(Number((currentFilter||currentMonthStr()).slice(0,4)));
        dialog.showModal();
    };
    ui("allDates").onclick=()=>select(null);
    ui("thisDate").onclick=()=>select(currentMonthStr());
    ui("cancelMonth").onclick=()=>dialog.close();
}

const sessionMessages=[];
function logNotice(msg){
    sessionMessages.unshift({msg,time:new Date(),read:false});
    sessionMessages.length=Math.min(15,sessionMessages.length);
    updateBadge();
}
function clearNotices(){
    sessionMessages.length=0;
    updateBadge();
}
function openNotices(){
    ui("noticeDialog").showModal();
    updateBadge();
    if(typeof pollInbox==="function") pollInbox();
}
function updateBadge(){
    if(!getSession()) return;
    const dialog=ui("noticeDialog"),ko=currentLang==="ko";
    const status=ui("inboxButton").textContent;
    const pending=Number(status.match(/Review (\d+)/)?.[1]||0);
    const retry=status.includes("Retry");
    const items=[];
    const view=(section,category="")=>{
        currentFilter=currentMonthStr();
        ui("bankFilter").value="all";
        goView(section,category);
    };
    const bankText=pending ? (ko?pending+"건 검토 대기":pending+" awaiting review") :
        retry ? (ko?"연결 확인":"Check connection") :
        status.includes("Synced") ? (ko?"검토할 내역 없음":"No payments awaiting review") :
        (ko?"받은 편지함 열기":"Open inbox");
    items.push(["bell",ko?"은행 알림":"Bank alerts",bankText,openInbox]);
    const sync=ui("syncStatus").textContent;
    if(!ui("syncPanel").hidden && activeProfile.cloud && !/^Syncing|^Synced/.test(sync)){
        items.push(["cloud",ko?"동기화 확인":"Check cloud sync",sync,()=>goView("profile")]);
    }
    const month=currentMonthStr(),rows=data.filter(row=>row.date.startsWith(month));
    if(rentInfo && currentCurrency==="₩" && new Date().getDate()>=rentInfo.day-(rentInfo.window||0)
        && !rows.some(row=>row.category==="Bills" && /\brent\b|월세|방세/i.test(row.name))){
        items.push(["home",ko?"월세 확인":"Check rent",shortDate(month+"-"+String(rentInfo.day).padStart(2,"0"))+" · "+(ko?"이번 달 기록 없음":"No rent entry this month"),()=>view("history","Bills")]);
    }
    const totals=budgetRows(rows);
    for(const category of ["Expenses","Bills"]){
        const goal=budgetGoals[category];
        if(!(goal>0)) continue;
        const used=totals.reduce((sum,row)=>sum+(row.category===category?row.amount:0),0);
        if(used>=goal*.8) items.push([category,t(category.toLowerCase()),Math.floor(used/goal*100)+(ko?"% 사용 · 이번 달":"% of this month’s budget used"),()=>view("analytics")]);
    }
    if(dialog.open){
        const makeRow=([icon,title,detail,action])=>{
            const row=document.createElement(action?"button":"div");
            row.className="noticeRow";
            row.innerHTML="<i>"+glyph(icon)+"</i><span><strong></strong><small></small></span>";
            row.querySelector("strong").textContent=title;
            row.querySelector("small").textContent=detail;
            if(action)row.onclick=()=>{dialog.close();action();};
            return row;
        };
        ui("noticeList").replaceChildren(...items.map(makeRow));
        ui("sessionNotices").hidden=!sessionMessages.length;
        ui("noticeLog").replaceChildren(...sessionMessages.map(entry=>{
            entry.read=true;
            return makeRow(["history",entry.msg,entry.time.toLocaleTimeString(localeCode(),{hour:"2-digit",minute:"2-digit"})]);
        }));
    }
    const count=pending+Number(retry)+items.length-1+sessionMessages.filter(entry=>!entry.read).length;
    ui("badge").hidden=!count;
    ui("badge").textContent=count>99?"99+":String(count);
    ui("bell").setAttribute("aria-label",label("notices")+(count?" ("+count+")":""));
}
