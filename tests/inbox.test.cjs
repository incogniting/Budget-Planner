const {test} = require("node:test");
const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {randomBytes} = require("node:crypto");
const fs = require("node:fs");
const vm = require("node:vm");
const {once} = require("node:events");
const path = require("node:path");

test("Shortcut POST to PHP, review, save and acknowledge",async t=>{
    const secret = () => randomBytes(32).toString("hex");
    const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"bp-test-"));
    const env = {...process.env,BP_DIR:dir,BP_WRITE:secret(),BP_READ:secret(),BP_KEY:secret()};
    const port = 20000 + Math.floor(Math.random()*30000);
    const host = "127.0.0.1:"+port;
    const server = spawn(env.PHP_BIN || "php",["-S",host],{env,windowsHide:true});
    t.after(async()=>{
        if (server.exitCode === null && server.pid) {
            const stopped = once(server,"exit");
            server.kill();
            await stopped;
        }
        fs.rmSync(dir,{recursive:true,force:true});
    });
    await once(server,"spawn");
    await new Promise(resolve=>setTimeout(resolve,500));
    const url = "http://"+host+"/inbox.php";
    const post = (key,body) => fetch(url,{method:"POST",headers:{
        "Content-Type":"application/json", Authorization:"Bearer "+key
    },body:JSON.stringify(body)});
    const item = {source:"Shinhan",amount:"12,500원",merchant:"스타벅스",eventId:"demo1"};
    assert.equal((await post("",item)).status,401);
    assert.equal((await post(env.BP_WRITE,{action:"list"})).status,403);
    assert.equal((await post(env.BP_READ,item)).status,403);
    for (const amount of ["100원 300원","인증번호 123456",-2,0]) {
        assert.equal((await post(env.BP_WRITE,{...item,amount})).status,422);
    }
    assert.equal((await (await post(env.BP_WRITE,item)).json()).duplicate,false);
    assert.equal((await (await post(env.BP_WRITE,item)).json()).duplicate,true);
    assert.ok(!fs.readFileSync(path.join(dir,"inbox.sqlite")).includes(item.merchant));
    const fields = {};
    const browser = vm.createContext({
        document:{addEventListener(){},getElementById:id=>fields[id]??={style:{},addEventListener(){},querySelectorAll:()=>[]}},
        activeProfile:{},getReconciliation:()=>({accounts:[],events:[]}),cloudSaved:async()=>true,confirm:()=>true,setInterval(){},showToast(){},
        fetch:(_,opts)=>fetch(url,opts), getSession:()=>true, currentCurrency:"₩",
        data:[],save:async()=>false,render:()=>{}
    });
    const app = fs.readFileSync("script.js","utf8");
    vm.runInContext(app.slice(app.indexOf("function validateTransaction"),app.indexOf("function exportCSV")),browser);
    vm.runInContext(fs.readFileSync("inbox.js","utf8"),browser);
    const connect = async value => {
        browser.document.getElementById("inboxToken").value=value;
        await fields.connectInbox.onsubmit({preventDefault(){}});
    };
    await connect("short");
    assert.match(fields.inboxStatus.textContent,/64-character/);
    await connect(env.BP_WRITE);
    assert.match(fields.inboxStatus.textContent,/Read token rejected/);
    browser.document.getElementById("rememberInbox").checked=true;
    browser.save=async()=>true;
    await connect("Bearer "+env.BP_READ);
    assert.equal(browser.activeProfile.inbox.token,env.BP_READ);
    browser.save=async()=>false;
    assert.equal(fields.inboxAmount.value,12500);
    assert.equal(fields.inboxName.value,item.merchant);
    await browser.finishCapture(true);
    assert.equal(browser.data.length,0);
    const read = async()=> (await (await post(env.BP_READ,{action:"list"})).json()).items;
    assert.equal((await read()).length,1);
    browser.save = async()=>true;
    await browser.finishCapture(true);
    assert.equal(browser.data.length,1);
    assert.equal((await read()).length,0);
    await post(env.BP_WRITE,{...item,eventId:"second",amount:7000});
    await browser.startInbox();
    assert.equal(browser.data.length,1);
    assert.match(fields.inboxButton.textContent,/Review 1/);
    browser.activeProfile.inbox.auto=true;
    browser.save=async()=>false;
    await browser.startInbox();
    assert.equal((await read()).length,1);
    browser.save=async()=>true;
    await browser.pollInbox();
    assert.equal(browser.data.length,1);
    assert.equal((await read()).length,1);
    await browser.finishCapture(true);
    assert.equal(browser.data.length,2);
    await post(env.BP_WRITE,{...item,eventId:"third",amount:7000});
    await browser.pollInbox();
    assert.equal(browser.data.length,2);
    assert.equal((await read()).length,1);
    const candidate={id:"rent1",source:"SOL Global",category:"Transfer",kind:"transfer",rentCandidate:true,amount:420000,date:"2026-12-15"};
    browser.fetch=async()=>({ok:true,json:async()=>({items:[candidate]})});
    await browser.pollInbox();
    assert.equal(browser.data.length,2);
    assert.equal(fields.inboxName.value,"Rent");
    assert.equal(fields.inboxCategory.value,"Bills");
    browser.data.push({...candidate,id:"earlier",date:"2026-12-13",category:"Bills",name:"Rent"});
    await browser.pollInbox();
    assert.match(fields.inboxStatus.textContent,/duplicate rent/);
    assert.equal(fields.inboxCategory.value,"Transfer");
    await fields.disconnectInbox.onclick();
    assert.equal(browser.activeProfile.inbox,undefined);
});
