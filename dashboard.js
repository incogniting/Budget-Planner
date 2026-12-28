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
    Travel:["Travel","교통·여행"],myAccounts:["Accounts","계좌"],manage:["Manage","관리"],
    trends:["Six-month trends","6개월 추이"],moreStats:["More insights","추가 분석"],
    notices:["Notifications","알림"],session:["This session","이번 세션"],clearNotices:["Clear","지우기"],
    repeatHelp:["Copy missing monthly entries into this month. No money moves.","이번 달에 빠진 반복 내역만 추가합니다. 실제 결제는 없습니다."],
    backupHelp:["JSON restores your budget. CSV is for spreadsheets. Both files are readable. Store them privately.","JSON은 예산 복원용이고 CSV는 스프레드시트용입니다. 두 파일을 안전하게 보관하세요."],
    backup:["Backups & exports","백업 및 내보내기"],todayMonth:["This month","이번 달"],cancel:["Cancel","취소"],
    home:["Home","홈"],analytics:["Analytics","분석"],history:["History","내역"],profile:["Profile","프로필"],
    add:["Add entry","내역 추가"],balance:["Available balance","사용 가능 금액"],income:["Income","수입"],out:["Spent","지출"],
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
    currentFilter=reportMonth(today());
    const name=getSession();
    ui("accountName").textContent=ui("userLine").textContent=name;
    ui("avatar").textContent=ui("initials").textContent=name.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
    ui("primaryNav").innerHTML=sections.map((key,i)=>
        (i===2?'<button id="mobileAdd" onclick="newEntry()">'+glyph("plus")+'</button>':'')+
        '<button data-view="'+key+'">'+glyph(key)+'<span data-label="'+key+'"></span></button>').join("");
    ui("quickLinks").innerHTML=["bank","Travel","Bills","Savings"].map(key=>
        '<button data-quick="'+key+'">'+glyph(key)+'<span data-label="'+key+'"></span></button>').join("");
    document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=glyph(el.dataset.icon));
    document.querySelectorAll("[data-view]").forEach(el=>el.onclick=()=>goView(el.dataset.view));
    document.querySelectorAll("[data-quick]").forEach(el=>el.onclick=()=>{
        if(el.dataset.quick==="bank"){
            ui("bankDialogTitle").textContent=label("bank");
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
    setupAnalysisDates();
    ui("historyDate").onchange=()=>{
        const day=ui("historyDate").value;
        if(day) currentFilter=reportMonth(day);
        render();
    };
    ui("clearDay").onclick=()=>{ui("historyDate").value="";render()};
    ui("privacy").onclick=()=>{privateAmounts=!privateAmounts;render()};
    ui("searchInput").oninput=ui("historyCategory").onchange=ui("order").onchange=render;
    ui("removeRow").onclick=()=>{const id=editingId;closeEdit();deleteItem(id)};
    ui("payRow").onclick=()=>{const id=editingId;closeEdit();openPayDebt(id)};
    for(const id of ["inboxButton","syncStatus"]) new MutationObserver(updateBadge).observe(ui(id),{childList:true,subtree:true});
    setInterval(updateBadge,60000);
    selectView("home");
}

let grain="month";
function analyticsKey(date){
    return grain==="year"?date.slice(0,4):grain==="day"?date:reportMonth(date);
}
function analyticsPeriod(){
    if(grain==="day") return ui("analysisDay").value;
    if(grain==="year") return ui("analysisYear").value;
    return currentFilter;
}
function setupAnalysisDates(){
    const year=ui("analysisYear"),day=ui("analysisDay");
    day.value=today();
    const now=day.value.slice(0,4);
    const years=new Set(Array.from({length:16},(_,i)=>String(+now+1-i)));
    for(const row of data)years.add(row.date.slice(0,4));
    for(const payment of Object.values(debtPayments).flat())years.add(payment.date.slice(0,4));
    year.replaceChildren(...[...years].sort().reverse().map(y=>new Option(y,y)));
    year.value=now;
    year.onchange=day.onchange=()=>{
        if(!day.value)day.value=today();
        render();
    };
    document.querySelectorAll("[data-grain]").forEach(button=>button.onclick=()=>{
        grain=button.dataset.grain;
        if(grain==="month"&&!currentFilter)currentFilter=reportMonth(today());
        render();
    });
}
function paintAnalysisDates(){
    const ko=currentLang==="ko";
    const labels=ko?{year:"연도",month:"월",day:"일"}:{year:"Year",month:"Month",day:"Day"};
    document.querySelectorAll("[data-grain]").forEach(button=>{
        button.textContent=labels[button.dataset.grain];
        button.setAttribute("aria-pressed",String(grain===button.dataset.grain));
    });
    ui("analysisYear").hidden=grain!=="year";
    ui("analysisDay").hidden=grain!=="day";
    if(grain!=="month"){
        ui("periodTitle").textContent=grain==="year"?analyticsPeriod():weekdayDate(analyticsPeriod());
        ui("periodDates").textContent="";
    }
    ui("period").disabled=grain!=="month";
}
function selectView(view){
    ui("period").disabled=false;
    sectionName=view;
    ui(view==="analytics"?"analyticsView":"homeView").prepend(document.querySelector(".balanceCard"));
    if(view==="analytics")ui("analyticsView").prepend(ui("analysisDates"));
    for(const key of sections)ui(key+"View").hidden=key!==view;
    document.querySelectorAll("[data-view]").forEach(el=>el.setAttribute("aria-current",el.dataset.view===view?"page":"false"));
    document.body.dataset.view=view;
}
function goView(view,category=""){
    selectView(view);
    ui("historyDate").value="";
    ui("searchInput").value="";
    ui("historyCategory").value=category;
    render();
    document.querySelector(".workspace").scrollTop=0;
    window.scrollTo({top:0,behavior:"instant"});
}
function newEntry(){
    const filter=ui("historyCategory").value;
    chooseExpense("f",sectionName==="history" && filter?filter:"Expenses");
    ui("fBank").value=ui("bankFilter").value==="all"?"":ui("bankFilter").value;
    ui("fDate").value=currentFilter && currentFilter!==reportMonth(today())?reportStart(currentFilter):today();
    ui("formErr").style.display="none";
    ui("entryDialog").showModal();
    ui("fName").focus();
}
function showRent(rule){
    rentInfo=rule;
    if(getSession())paintBills();
}
function hasRentEntry(month){
    return data.some(row=>row.category==="Bills" && row.date.startsWith(month) && (row.subcategory==="Rent"||/\brent\b|월세|방세/i.test(row.name)));
}
async function setRentStatus(month,paid){
    if(!activeProfile || hasRentEntry(month) || paidRentMonths.includes(month)===paid) return;
    const ko=currentLang==="ko";
    const prompt=paid
        ? (ko?"월세를 납부 완료로 표시할까요? 지출은 추가되지 않습니다.":"Mark rent paid? No expense will be added.")
        : (ko?"월세 납부 표시를 취소할까요?":"Undo the paid mark for rent?");
    if(!confirm(month+" · "+prompt)) return;
    const previous=paidRentMonths,profile=activeProfile;
    const next=paid ? [...previous,month] : previous.filter(value=>value!==month);
    paidRentMonths=next;
    const saved=await save();
    if(profile!==activeProfile) return;
    if(saved===false && paidRentMonths===next) paidRentMonths=previous;
    paintBills();
    updateBadge();
}
function paintBills(){
    const bank=ui("bankFilter").value;
    const period=currentFilter||reportMonth(today());
    const dueMonth=day=>day<cycleDay?monthShift(period,1):period;
    const month=dueMonth(rentInfo?.day||cycleDay);
    const bills=[];
    if(rentInfo && currentCurrency==="₩" && (bank==="all"||bank===rentInfo.bank)){
        const paid=hasRentEntry(month)||paidRentMonths.includes(month);
        const date=month+"-"+String(rentInfo.day).padStart(2,"0");
        bills.push({name:label("rent"),amount:rentInfo.amount,bank:rentInfo.bank,date,paid,rent:true});
    }
    for(const row of data){
        const month=dueMonth(row.billingDay||+row.date.slice(-2));
        if(row.category!=="Bills"||!row.recurring||row.date.slice(0,7)>=month||
            (bank!=="all"&&bankGroup(row)!==bank)|| (rentInfo&&(row.subcategory==="Rent"||/\brent\b|월세|방세/i.test(row.name))))continue;
        const same=x=>x.category==="Bills"&&x.name===row.name&&bankOf(x)===bankOf(row);
        if(data.some(x=>same(x)&&x.date>row.date&&x.date.slice(0,7)<=month))continue;
        const last=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
        bills.push({name:row.name,amount:row.amount,bank:bankOf(row),date:month+"-"+String(Math.min(last,row.billingDay||+row.date.slice(-2))).padStart(2,"0")});
    }
    ui("dueRows").innerHTML=bills.sort((a,b)=>a.date.localeCompare(b.date)).map(b=>
        '<button class="ledgerRow billRow"><i class="bubble Travel">'+glyph("home")+'</i><span><strong>'+esc(b.name)+'</strong><small>'+esc([b.paid?label("paid"):label("due"),shortDate(b.date),b.bank].filter(Boolean).join(" · "))+'</small></span><b>'+esc(cash(b.amount))+'</b></button>').join("")||'<p class="quiet">'+label("clear")+'</p>';
    ui("dueRows").querySelectorAll("button").forEach((el,index)=>{
        const bill=bills[index];
        if(bill.rent && !hasRentEntry(month)){
            const ko=currentLang==="ko";
            el.querySelector("small").textContent+=" · "+(bill.paid?(ko?"취소":"Undo"):(ko?"납부 완료 표시":"Mark paid"));
            el.onclick=()=>setRentStatus(month,!bill.paid);
        }else el.onclick=()=>goView("history","Bills");
    });
}
function weekdayDate(date){
    return new Date(date+"T12:00:00").toLocaleDateString(localeCode(),{weekday:"short",day:"numeric",month:"short",year:"numeric"});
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
        const meta=[id==="historyRows"?weekdayDate(row.date):shortDate(row.date),bankOf(row)!==row.name?institution(bankOf(row)):"",expenseLabel(row.subcategory||cat)||(id==="historyRows"?Array.from(ui("fCategory").options).find(o=>o.value===cat)?.textContent:"")];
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
    ui("sparkline").innerHTML=privateAmounts?"":'<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#46efb2" stop-opacity=".32"/><stop offset="1" stop-color="#46efb2" stop-opacity="0"/></linearGradient></defs><path d="'+path+' L400 140H0Z" fill="url(#fade)"/><path d="'+path+'" stroke="#72f6ca" stroke-width="3" fill="none"/>';
}
function paintDashboard(records,totals,left,repayments){
    if(!getSession())return;
    document.querySelectorAll("[data-label]").forEach(el=>el.textContent=label(el.dataset.label));
    ui("mobileAdd").setAttribute("aria-label",label("add"));
    ui("bankFilter").options[0].textContent=label("accounts");
    ui("bankDialogTitle").textContent=label("bank");
    ui("bankFilter").setAttribute("aria-label",label("bank"));
    ui("periodTitle").textContent=currentFilter ? new Date(currentFilter+"-01T12:00:00").toLocaleDateString(localeCode(),{month:"long",year:"numeric"}) : label("any");
    const bankButton=ui("quickLinks").querySelector("[data-quick=bank] span");
    if(ui("bankFilter").value!=="all") bankButton.textContent=ui("bankFilter").selectedOptions[0].textContent;
    ui("periodDates").textContent=currentFilter && cycleDay!==1 ? shortDate(reportStart(currentFilter))+" – "+shortDate(reportEnd(currentFilter)):"";
    ui("clearDay").textContent=currentLang==="ko"?"지우기":"Clear";
    ui("dayLabel").textContent=currentLang==="ko"?"날짜 검색":"Find a day";
    ui("privacy").setAttribute("aria-pressed",String(privateAmounts));
    ui("privacy").setAttribute("aria-label",privateAmounts?label("show"):label("hide"));
    ui("eye").innerHTML=glyph("eye",privateAmounts?" M3 3L21 21":"");
    ui("net").textContent=cash(left);
    ui("cashIn").textContent=(privateAmounts?"":"+")+cash(totals.Income);
    ui("cashOut").textContent=cash(-totals.Expenses-totals.Bills);
    updateBadge();
    plotBalance(records,repayments);
    if(sectionName==="home") paintAccounts(records);
    if(sectionName==="analytics"){paintAnalysisDates();paintInsights(records,totals,left);paintTrends();}
    const sorted=[...records].reverse().sort((a,b)=>b.date.localeCompare(a.date));
    ledger("recentRows",sorted.slice(0,4));
    paintBills();
    chooseOptions(ui("historyCategory"),[["",label("categories")],...Array.from(ui("fCategory").options,o=>
        [[o.value,o.text],...(categoryGroups()[o.value]||[]).map(([key])=>[key,"↳ "+expenseLabel(key)])]).flat()]);
    chooseOptions(ui("order"),[["latest",label("latest")],["largest",label("largest")]]);
    if(sectionName==="history"){
        const query=ui("searchInput").value.toLowerCase().trim(),cat=ui("historyCategory").value;
        if(ui("order").value==="largest")sorted.sort((a,b)=>b.amount-a.amount);
        ledger("historyRows",sorted.filter(r=>(!ui("historyDate").value||r.date===ui("historyDate").value)&&(!cat||r.category===cat||r.subcategory===cat)&&
            [r.name,r.date,weekdayDate(r.date),bankOf(r),institution(bankOf(r)),expenseLabel(r.subcategory||r.category),maskedIdentifier(r.metadata?.accountId)].join(" ").toLowerCase().includes(query)));
    }
}

function setupMonths(){
    const dialog=ui("monthDialog");
    let year;
    function select(month){
        currentFilter=month;
        ui("historyDate").value="";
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
        paintYear(Number((currentFilter||reportMonth(today())).slice(0,4)));
        dialog.showModal();
    };
    ui("allDates").onclick=()=>select(null);
    ui("thisDate").onclick=()=>select(reportMonth(today()));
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
        currentFilter=reportMonth(today());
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
    const month=currentMonthStr();
    if(rentInfo && currentCurrency==="₩" && new Date().getDate()>=rentInfo.day-(rentInfo.window||0)
        && !hasRentEntry(month) && !paidRentMonths.includes(month)){
        items.push(["home",ko?"월세 · 납부 완료 표시":"Rent · Mark paid",shortDate(month+"-"+String(rentInfo.day).padStart(2,"0"))+" · "+(ko?"이번 달 기록 없음":"No rent entry this month"),()=>setRentStatus(month,true)]);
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

function accountFor(row){
    const m=row.metadata;
    return m?.accountId ? resolveMappedAccount(m.source,m.accountId) : null;
}
function paintAccounts(records){
    const bank=ui("bankFilter").value;
    const list=ui("cardRail"),cards=new Map();
    const ko=currentLang==="ko";
    for(const source of reportBanks()){
        if(bank==="all"||bank===source)cards.set(source,{name:reportBankName(source),bank:source,masks:new Set(),rows:[]});
    }
    for(const account of getReconciliation().accounts){
        if(!account.owned)continue;
        for(const alias of account.aliases){
            const mask=maskedIdentifier(alias.accountId);
            if(mask)cards.get(bankGroup(alias))?.masks.add(mask);
        }
    }
    for(const row of records){
        const card=cards.get(bankGroup(row));
        if(!card)continue;
        const mapped=accountFor(row);
        if(mapped&&!mapped.owned)continue;
        const mask=maskedIdentifier(row.metadata?.accountId);
        if(mask)card.masks.add(mask);
        card.rows.push(row);
    }
    list.replaceChildren();
    for(const card of cards.values()){
        const tile=document.createElement("button");
        tile.className="bankTile";
        const color=({"Shinhan":"#2869eb","Shinhan Card":"#2869eb",KB:"#eaad18","Hyundai Card":"#828ba1","T-money":"#bc50a5"})[card.bank]||"var(--mint)";
        tile.style.setProperty("--bank",color);
        const spent=card.rows.reduce((sum,row)=>sum+(["Expenses","Bills","Travel"].includes(row.category)?row.amount:row.category==="Refund"?-row.amount:0),0);
        card.mask=card.masks.size>1 ? (ko?card.masks.size+"개 계좌":card.masks.size+" linked IDs") : [...card.masks][0];
        const title=card.name.replace(/(?:\d[ .-]*){8,}/g,"••••");
        tile.innerHTML='<strong>'+glyph(card.bank==="T-money"?"Travel":"Debt")+esc(title)+'</strong><small>'+
            esc([card.name!==reportBankName(card.bank)?institution(card.bank):"",privateAmounts?"••••":card.mask].filter(Boolean).join(" · ")||(ko?"계좌번호 미지정":"No linked ID"))+
            '</small><b>'+esc(cash(spent))+'</b><small>'+(ko?"순지출":"Net spent")+'</small>';
        tile.onclick=()=>{
            const dialog=ui("bankDialog");
            ui("bankDialogTitle").textContent=title;
            if(!card.rows.length){goView("history");ui("bankFilter").value=card.bank;render();return;}
            ledger("bankChoices",card.rows.slice().sort((a,b)=>b.date.localeCompare(a.date)));
            ui("bankChoices").querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>dialog.close(),{capture:true}));
            dialog.showModal();
        };
        list.append(tile);
    }
    if(!cards.size){
        const link=document.createElement("button");
        link.className="bankTile";
        link.textContent=ko?"+ 계좌 연결":"+ Link a masked account";
        link.onclick=openAccountManager;
        list.append(link);
    }
}
function trendSeries(rows,months,key=reportMonth){
    return months.map(month=>{
        const totals={Income:0,Expenses:0,Travel:0,Bills:0,Savings:0,Debt:0,Groceries:0,Food:0,Shopping:0,Health:0,Other:0};
        for(const row of rows){
            const date=key(row.date);
            if(row.category==="Debt"&&date<=month){
                const paid=(debtPayments[row.id]||[]).reduce((s,p)=>s+(key(p.date)<=month?p.amount:0),0);
                totals.Debt+=Math.max(0,row.amount-paid);
            }else if(date===month){
                if(row.category==="Expenses") totals[row.subcategory||"Other"]+=row.amount;
                if(row.category==="Refund") totals.Expenses-=row.amount;
                else if(Object.hasOwn(totals,row.category))totals[row.category]+=row.amount;
            }
        }
        return totals;
    });
}
function paintInsights(records,totals,left){
    const box=ui("cycleInsights"), ko=currentLang==="ko";
    box.replaceChildren();
    function metric(title,value,detail,filter){
        if(grain!=="month")filter=null;
        const el=document.createElement(filter?"button":"div");
        if(filter)el.onclick=()=>goView("history",filter);
        for(const [tag,text] of [["span",title],["strong",privateAmounts?"••••":value],["small",detail]]){
            const item=document.createElement(tag);
            item.textContent=text;
            el.append(item);
        }
        box.append(el);
    }
    const live=grain==="month" && currentFilter===reportMonth(today());
    if(live){
        const days=(Date.parse(reportEnd(currentFilter))-Date.parse(today()))/86400000+1;
        metric(ko?"하루 사용 가능액":"Available per day",cash(Math.max(0,left)/days),
            ko?"오늘 포함 "+days+"일":days+" days including today");
    }else metric(ko?"순지출":"Net spending",cash(totals.Expenses+totals.Bills),ko?"환불 차감":"After refunds");
    metric(ko?"저축률":"Savings rate",totals.Income>0?Math.round(totals.Savings/totals.Income*100)+"%":"—",
        totals.Income>0?(ko?"수입 대비 저축":"Share of recorded income"):(ko?"기록된 수입 없음":"No income recorded"),"Savings");
    const sums=new Map();
    for(const r of records){
        if(!["Expenses","Travel","Bills"].includes(r.category))continue;
        const k=r.subcategory||r.category;
        sums.set(k,(sums.get(k)||0)+r.amount);
    }
    const top=[...sums].sort((a,b)=>b[1]-a[1])[0];
    metric(ko?"최대 지출":"Largest spending category",top?cash(top[1]):"—",
        top&&!privateAmounts?(expenseLabel(top[0])||t(top[0].toLowerCase()))+(grain==="month"?" ›":""):(ko?"환불 전":"Before refunds"),top?.[0]);
}
function paintTrends(){
    const selected=analyticsPeriod()||reportMonth(today());
    const months=Array.from({length:6},(_,i)=>{
        if(grain==="year")return String(+selected+i-5);
        if(grain==="month")return monthShift(selected,i-5);
        const d=new Date(selected+"T00:00:00Z");
        d.setUTCDate(d.getUTCDate()+i-5);
        return d.toISOString().slice(0,10);
    });
    const bank=ui("bankFilter").value;
    const series=trendSeries(data.filter(r=>bank==="all"||bankGroup(r)===bank),months,analyticsKey);
    const fmtMonth=m=>grain==="year"?m:grain==="day"?m.slice(-2):
        new Date(m+"-01T12:00:00").toLocaleDateString(localeCode(),{month:"short"});
    const headings=currentLang==="ko"?{year:"6년 추이",month:"6개월 추이",day:"6일 추이"}:
        {year:"Six-year trends",month:"Six-month trends",day:"Six-day trends"};
    document.querySelector(".trendHeader h2").textContent=headings[grain];
    ui("trendRange").textContent=months[0]+" – "+months[5];
    const grid=ui("trendGrid");
    let breakdown=ui("breakdown");
    const korean=currentLang==="ko";
    if(!breakdown){
        breakdown=document.createElement("button");
        breakdown.className="link";
        breakdown.id="breakdown";
        breakdown.onclick=()=>{
            breakdown.classList.toggle("showChildren");
            paintTrends();
        };
        grid.previousElementSibling.append(breakdown);
    }
    const children=breakdown.classList.contains("showChildren");
    breakdown.textContent=children?(korean?"전체 분류":"All categories"):(korean?"지출 세부 내역":"Expense breakdown");
    breakdown.setAttribute("aria-pressed",String(children));
    const opened=new Set(Array.from(grid.querySelectorAll("details[open]"),d=>d.dataset.key));
    grid.replaceChildren();
    for(const [key,color,line] of children?
        [["Travel","#4287eb",true],["Groceries","#16b58b"],["Food","#f27869"],["Shopping","#9872dc"],["Health","#e69a28",true],["Other","#14ae93"]]:
        [["Expenses","#f27869"],["Travel","#4287eb",true],["Bills","#9872dc"],["Savings","#16b58b",true],["Debt","#e69a28",true],["Income","#14ae93"]]){
        const values=series.map(m=>m[key]);
        const max=Math.max(0,...values),min=Math.min(0,...values);
        const y=v=>92-78*(v-min)/(max-min||1);
        const points=values.map((v,i)=>[20+i*44,y(v)]);
        const baseline=y(0);
        const path=points.map(p=>p.join(",")).join(" ");
        const chart=line?'<polygon points="20,92 '+path+' 240,92" fill="currentColor" opacity=".12"/><polyline points="'+path+'" stroke="currentColor" fill="none" stroke-width="3"/>'+
            points.map(([x,h])=>'<circle cx="'+x+'" cy="'+h+'" r="4" fill="var(--surface)" stroke="currentColor" stroke-width="2"/>').join(""):
            points.map(([x,h],i)=>'<rect x="'+(x-13)+'" width="26" y="'+Math.min(h,baseline)+'" height="'+Math.abs(h-baseline)+'" rx="4" fill="currentColor" opacity="'+(i===5?1:.55)+'"/>').join("");
        const card=document.createElement("details");
        card.dataset.key=key;card.open=opened.has(key);
        card.style.setProperty("--plot",color);
        const ko=currentLang==="ko";
        const title=children&&key==="Other"?(ko?"기타 및 미분류":"Other & general"):expenseLabel(key)?expenseLabel(key):key==="Expenses"?(ko?"기타 지출 · 교통 제외":"Expenses · excl. travel"):key==="Debt"?(ko?"남은 부채":"Debt remaining"):t(key.toLowerCase());
        card.innerHTML='<summary><span>'+esc(title)+'</span><strong>'+esc(cash(values[5]))+'</strong><svg aria-hidden="true" viewBox="0 0 260 102"><path d="M0 14H260M0 53H260M0 92H260" stroke="var(--border)" stroke-dasharray="4 4"/>'+
            (privateAmounts?"":chart)+'</svg><div>'+months.map(d=>'<small>'+fmtMonth(d)+'</small>').join("")+'</div></summary>'+
            months.map((m,i)=>'<p>'+m+'<b>'+esc(cash(values[i]))+'</b></p>').join("");
        grid.append(card);
    }
}
