const {webkit}=require("playwright-core");
const {Miniflare,convertV4MiniflareOptions}=require("miniflare");
const {randomBytes,createHash}=require("node:crypto");
const assert=require("node:assert/strict");
const secrets=[0,1].map(i=>createHash("sha256").update("account/v1/Demo"+i).digest("hex"));
const ids=secrets.map(s=>createHash("sha256").update(s).digest("hex"));
const opts={modules:["friends.mjs","worker.mjs","alerts.mjs"].map(path=>({type:"ESModule",path})),
    compatibilityDate:"2026-01-01",ratelimits:{REQUEST_LIMIT:{namespace_id:'71031',simple:{limit:120,period:60}},SIGNUP_LIMIT:{namespace_id:'71032',simple:{limit:5,period:60}}},
    durableObjects:{QUEUE:{className:"FriendInbox",useSQLite:true}}};
const mf=new Miniflare(convertV4MiniflareOptions?convertV4MiniflareOptions(opts):opts);
(async()=>{
const browser=await webkit.launch();
try{
    const origin="https://example.org";
    const password="example test password 0123";
    const context=await browser.newContext({viewport:{width:390,height:844}});
    async function page(i,join=true,ctx=context){
        const p=await ctx.newPage();
        p.setDefaultTimeout(9000);
        p.on("pageerror",e=>console.error(e.message));
        await p.route("**/*",async r=>{
            const req=r.request(),path=new URL(req.url()).pathname;
            if(!path.startsWith("/api/")) return r.fulfill({path:"friends/public/"+(path.slice(1)||"index.html")});
            const body=req.postData();
            assert(!body.includes(password)&&!body.includes("Demo"));
            const res=await mf.dispatchFetch(req.url(),{method:"POST",body,headers:req.headers()});
            if(!res.ok) console.log(path.split("/").pop(),res.status);
            return r.fulfill({status:res.status,contentType:"application/json",body:await res.text()});
        });
        await p.goto(origin+"/");
        assert(!p.url().includes("#"));
        if(join){
            await p.click("#tabRegister");
            await p.fill("#regUser","Demo"+i);
            for(const id of ["regPass","regPass2"]) await p.fill("#"+id,password);
            await p.click("#btnRegister");
        }else{
            await p.fill("#loginUser","Demo"+i);
            await p.fill("#loginPass",password);
            await p.click("#btnLogin");
        }
        await p.waitForSelector("#dashboardPage");
        return p;
    }
    const a=await page(0), b=await page(1);
    const credentials=p=>p.evaluate(async()=>({
        read:inboxKey,send:await friends.hash("send/"+activeProfile.credential),
        auth:activeProfile.credential,key:activeProfile.receiver
    }));
    const A=await credentials(a),B=await credentials(b);
    assert.equal(await a.evaluate(()=>cycleDay),1);
    await a.evaluate(async()=>{
        openSettings();ui("cycleDay").value="10";
        await saveSettingsModal();await activeProfile.syncing;
    });
    assert.equal(await b.evaluate(()=>cycleDay),1);
    for(const k in A) assert(A[k]&&B[k]&&A[k]!==B[k]);
    const post=(i,key,obj,kind="inbox.php",invite="")=>mf.dispatchFetch(origin+"/api/"+ids[i]+"/"+kind,{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key,"X-Account-Hash":invite},
        body:JSON.stringify(obj)
    });
    const list={action:"list",version:3};
    for(const body of [{action:"read"},{action:"write"}])
        assert.equal((await post(1,A.auth,body,"vault")).status,401);
    assert.equal((await post(1,A.auth,{action:"create"},"vault",secrets[0])).status,403);
    assert.equal((await post(1,A.auth,{action:"create"},"vault",secrets[1])).status,409);
    assert.equal((await post(1,A.read,list)).status,401);
    assert.equal((await post(0,A.send,list)).status,422);
    assert.equal((await post(0,A.send,{amount:1234})).status,422);
    await a.addScriptTag({content:await a.evaluate(()=>parserRules)});
    const sealed=await a.evaluate(()=>sealAlertV2(JSON.stringify({
        source:"SOL Global",text:"출금 4,900원 씨유CU테스트 123-***-*12345 "+new Date(Date.now()+9*3600000).toISOString().slice(0,19).replaceAll("-",".").replace("T"," "),eventId:crypto.randomUUID()
    }),base64(nacl.box.keyPair.fromSecretKey(decode(activeProfile.receiver)).publicKey)));
    assert.equal((await post(1,A.send,{sealed})).status,401);
    for(const duplicate of [false,true]) assert.deepEqual(await (await post(0,A.send,{sealed})).json(),{queued:true,duplicate});
    const items=async(i,key)=>(await (await post(i,key,list)).json()).items;
    assert.equal((await items(1,B.read)).length,0);
    const rows=await items(0,A.read);
    assert.equal(rows.length,1);
    assert.equal((await post(0,B.read,{action:"ack",id:rows[0].id})).status,401);
    await a.evaluate(async()=>{await pollInbox();await activeProfile.syncing});
    await a.waitForFunction(()=>data.length===1);
    assert.equal(await a.evaluate(()=>data[0].amount),4900);
    const restored=await page(0,false,await browser.newContext());
    assert((await credentials(restored)).key===A.key);
    assert.equal(await restored.evaluate(()=>cycleDay),10);
    assert.equal(await restored.evaluate(()=>data.length),1);
    await restored.evaluate(async()=>{
        openSettings();
        if(!ui("cycleDay").options[0].text.startsWith("Off")) throw Error("Missing Off option");
        ui("cycleDay").value="1";
        await saveSettingsModal();
        await activeProfile.syncing;
    });
    const calendar=await page(0,false,await browser.newContext());
    assert.deepEqual(await calendar.evaluate(()=>[cycleDay,reportMonth("2026-01-09"),data.length]),[1,"2026-01",1]);
    assert.equal(await b.evaluate(()=>data.length),0);
    console.log("Account isolation, claim replay, encrypted queue, duplicate and restore checks passed");
}finally{await browser.close();await mf.dispose()}
})().catch(e=>{console.error(e);process.exitCode=1});
