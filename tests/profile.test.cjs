const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = path => fs.readFileSync(path,"utf8");
const store = new Map();
const context = vm.createContext({
    crypto, TextEncoder, TextDecoder, atob, btoa,
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    window:{addEventListener(){}}
});
const run = code => vm.runInContext(code,context);
const app = read("script.js");
new vm.Script(read("profile.js")+"\n"+app);
for(const [,code] of read("contact.html").matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code);
run(read("profile.js"));
run(app.slice(app.indexOf("function validateTransaction"),app.indexOf("function exportCSV")));
run(`var data=[], debtPayments={}, currentCurrency="₩", currentLang="en", currentTheme="dark", currentFont=0;
let savingsGoalsList=[], budgetGoals={}, FONTS=[{}];
function applyFont(){} function applyTheme(){} function applyLanguage(){} function updateCurrencySymbols(){}`);
const row = {name:"Rent", category:"Debt", amount:500, recurring:true, date:"2024-01-31", id:"a"};
test("month-end, leap year, latest amount, no duplicate or future copies",()=>{
    context.data = [row,{...row,id:"b",date:"2023-12-31",amount:100},{...row,name:"Later",date:"2027-01-31"}];
    assert.equal(run('carryForward("2024-01")'),0);
    assert.equal(run('carryForward("2024-02")'),1);
    assert.equal(run('carryForward("2024-02")'),0);
    assert.equal(context.data.at(-1).date,"2024-02-29");
    assert.equal(context.data.at(-1).amount,500);
    run('carryForward("2024-03")');
    assert.equal(context.data.at(-1).date,"2024-03-31");
    run('carryForward("2025-02")');
    assert.equal(context.data.at(-1).date,"2025-02-28");
});
test("encrypted migration, backup, invalid input, ordered saves and wrong password",async()=>{
    store.set("budgetData_demo",JSON.stringify([row]));
    store.set("budgetData_demo_debtPayments",JSON.stringify({a:[{id:"p",amount:5,date:"2024-02-02",note:"private"}]}));
    store.set("bp_settings_demo",JSON.stringify({savingsGoals:[{name:"Trip",current:1,target:5}]}));
    await run('openProfile("demo","test")');
    assert.equal(store.size,1);
    assert.ok(!store.get("bp_vault_demo").includes("private"));
    assert.equal(run('parseBackup(snapshot()).payments.a[0].amount'),5);
    assert.equal(run('parseBackup(snapshot()).settings.savingsGoals[0].name'),"Trip");
    assert.throws(()=>run('parseBackup({...snapshot(),payments:{bad:[{}]}})'));
    await run('activeProfile.inbox={token:"test-inbox-secret",auto:true}; save(); data[0].amount=700; save()');
    assert.ok(!store.get("bp_vault_demo").includes("test-inbox-secret"));
    assert.ok(!run("JSON.stringify(snapshot())").includes("test-inbox-secret"));
    await assert.rejects(run('openProfile("demo","wrong")'));
    await run('openProfile("demo","test")');
    assert.equal(run("data[0].amount"),700);
    assert.equal(run("activeProfile.inbox.token"),"test-inbox-secret");
});

test("dashboard boots, registers and opens an encrypted profile",async()=>{
    const noop = ()=>{};
    const elements = new Map();
    const element = id => {
        if (!elements.has(id)) elements.set(id,new Proxy({
            style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:noop},
            value:"", parentElement:{}, previousElementSibling:{}, querySelector:element, dataset:{}, options:[], children:[], querySelectorAll:()=>[],
            getContext:()=>new Proxy({},{get:()=>noop})
        },{get:(obj,k)=>obj[k]??noop}));
        return elements.get(id);
    };
    const browser = vm.createContext({crypto, TextEncoder, TextDecoder, atob, btoa,
        localStorage:context.localStorage, requestAnimationFrame:noop,clearTimeout:noop,setTimeout:noop,
        document:{body:element("body"),documentElement:element("html"),addEventListener:noop,
            getElementById:element,querySelectorAll:()=>[],querySelector:element,createElement:element}});
    browser.Option=class {constructor(text,value){this.text=text;this.value=value}}; browser.window=browser;
    browser.addEventListener=noop;
    vm.runInContext(read("profile.js")+"\n"+app,browser);
    element("regUser").value="Samir Rai";
    element("regPass").value=element("regPass2").value="a long phrase";
    await browser.register();
    assert.equal(vm.runInContext("getSession()",browser),"Samir Rai");
    browser.showApp("Samir Rai");
    vm.runInContext(`data=[["Income",1000,"KB"],["Travel",300,"T-money"],["Transfer",500,"KB"],["Refund",50,"KB"],["Expenses",100,"SOL Global"]].map(([category,amount,source],i)=>validateTransaction({id:"r"+i,source,category,amount,name:"test",date:today()}))`,browser);
    for(const [bank,left] of [["all",650],["KB",1050],["T-money",300],["Shinhan",100]]){
        element("bankFilter").value=bank;
        browser.render();
        assert.equal(element("amountLeft").textContent,browser.fmt(left));
    }
});

test("static host fallback offers an addressed draft without claiming delivery",async()=>{
    const code = read("contact.html").split("<script>")[1].split("</script>")[0];
    const link = {};
    const field = {style:{},value:"visitor@example.org",append(){}};
    const page = vm.createContext({selectedTopic:"General",fetch:async()=>({ok:false}),
        document:{getElementById:()=>field,querySelector:()=>field,createElement:()=>Object.assign(link,{style:{}})}});
    await vm.runInContext(code.slice(code.indexOf("async function sendContact"),code.indexOf("/* ── RESET FORM"))+"\nsendContact()",page);
    assert.ok(link.href.startsWith("mailto:sr3790862@gmail.com?"));
});
