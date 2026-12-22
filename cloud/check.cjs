const {Miniflare,convertV4MiniflareOptions}=require("miniflare");
const {randomBytes}=require("node:crypto");
const assert=require("node:assert/strict");
const secret=()=>randomBytes(32).toString("hex");
const bindings={BP_READ:secret(),BP_WRITE:secret(),BP_KEY:secret()};
const opts={modules:[{type:"ESModule",path:"worker.mjs"},{type:"ESModule",path:"alerts.mjs"}],compatibilityDate:"2026-01-01",
    bindings,durableObjects:{QUEUE:{className:"Inbox",useSQLite:true}}};
const mf=new Miniflare(convertV4MiniflareOptions ? convertV4MiniflareOptions(opts) : opts);
async function post(body,key=bindings.BP_WRITE){
    const res=await mf.dispatchFetch("https://example.org/inbox.php",{method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify(body)});
    return {status:res.status,body:await res.json()};
}
(async()=>{
    const {rentMatch}=await import("./worker.mjs");
    const rule={bank:"Shinhan",amount:420000,day:15,window:3};
    const sample={source:"SOL Global",amount:rule.amount,kind:"transfer",date:"2026-12-15"};
    for(const day of [11,12,15,18,19]){
        assert.equal(rentMatch({...sample,date:"2026-12-"+day},rule),day>=12 && day<=18);
    }
    assert.ok(rentMatch({...sample,source:"Shinhan"},rule));
    for(const change of [{source:"KB"},{amount:44},{kind:"deposit"},{kind:"withdrawal"},{kind:"refund"},{kind:"payment"}]){
        assert.equal(rentMatch({...sample,...change},rule),false);
    }
    const capture={source:"Shinhan",amount:"12,500원",eventId:"test"};
    const read=body=>post(body,bindings.BP_READ);
    assert.equal((await post(capture,secret())).status,401);
    assert.equal((await post({action:"list"})).status,422);
    assert.equal((await post({...capture,message:"test"})).status,422);
    assert.equal((await post({...capture,amount:"500원 800원"})).status,422);
    assert.equal((await post(capture)).body.queued,true);
    assert.equal((await post(capture)).body.duplicate,true);
    const {items}= (await read({action:"list"})).body;
    assert.equal(items.length,1);
    assert.equal(items[0].amount,12500);
    assert.ok((await read({action:"ack",id:items[0].id})).body.ok);
    assert.equal((await read({action:"list"})).body.items.length,0);
    for(const [source,label] of [["SOL Global","SOL Global"],["KB스타뱅킹","KB"],["현대카드","Hyundai Card"],["MobileTmoney","T-money"]]){
        assert.equal((await post({...capture,source})).body.queued,true);
        const [row]=(await read({action:"list"})).body.items;
        assert.equal(row.source,label);
        assert.equal(row.amount,12500);
        await read({action:"ack",id:row.id});
    }
    assert.equal((await post({...capture,source:"unknown"})).status,422);
    for(const [type,category] of [["입금","Income"],["출금","Expenses"],["환불","Refund"],["이체","Transfer"],["승차","Travel"],["승인","Travel"]]){
        assert.ok((await post({...capture,eventId:secret(),source:"MobileTmoney",type})).body.queued);
        const [row]=(await read({action:"list"})).body.items;
        assert.equal(row.category,category);
        await read({action:"ack",id:row.id});
    }
    assert.equal((await post({...capture,type:"입금 123원"})).status,422);
    const sealed="BP1"+randomBytes(328).toString("base64");
    assert.ok((await post({sealed})).body.queued);
    assert.ok((await post({sealed})).body.duplicate);
    assert.equal((await read({action:"list"})).status,409);
    const result=await read({action:"list",version:2});
    assert.equal(result.body.items[0].sealed,sealed);
    assert.equal(result.body.items[0].amount,undefined);
    assert.equal((await post({action:"requireEncrypted"})).status,422);
    assert.ok((await read({action:"requireEncrypted"})).body.required);
    assert.equal((await post(capture)).status,422);
    assert.equal((await post({sealed,amount:100})).status,422);
    assert.equal((await post({sealed})).status,200);
    console.log("Cloudflare inbox checks passed");
})().finally(()=>mf.dispose());
