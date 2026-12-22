// Run from cloud/ after building with playwright-core, WebKit and Miniflare installed.
const {webkit}=require('playwright-core'), assert=require('node:assert/strict');
const {Miniflare,convertV4MiniflareOptions}=require('miniflare');
const bindings={BP_READ:'a'.repeat(64),BP_WRITE:'b'.repeat(64),BP_KEY:'c'.repeat(64)};
const opts={modules:[{type:"ESModule",path:"worker.mjs"},{type:"ESModule",path:"alerts.mjs"}],compatibilityDate:"2026-01-01",bindings,durableObjects:{QUEUE:{className:"Inbox",useSQLite:true}}};
const mf=new Miniflare(convertV4MiniflareOptions ? convertV4MiniflareOptions(opts) : opts);
(async()=>{
const b=await webkit.launch({headless:true});
try{
async function page(){
const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(12000);
p.on('pageerror',e=>console.log('error',e.message));
p.on('dialog',d=>d.accept());
await p.route('**/*',async r=>{
const req=r.request(), path=new URL(req.url()).pathname;
if(path==='/vault'||path==='/inbox.php'){
 const body=req.postData();assert(!body.includes("Example salary")&&!body.includes("test password"));
 const res=await mf.dispatchFetch(req.url(),{method:"POST",body,headers:req.headers()});
 console.log(path,res.status);return r.fulfill({status:res.status,contentType:'application/json',body:await res.text()});
}
return r.fulfill({path:'public/'+(path.slice(1)||'index.html')});
});
await p.goto('https://example.org/');return p;
}
const p=await page(),q=await page(), pass='test password 123!';
await p.click('#tabRegister');await p.fill('#regUser','Demo');
for(const id of ['regPass','regPass2'])await p.fill('#'+id,pass);
await p.click('#btnRegister');await p.waitForSelector('#dashboardPage');
const key=await p.evaluate(async()=>{
inboxKey='a'.repeat(64);activeProfile.inbox={token:inboxKey};
activeProfile.receiver=base64(nacl.box.keyPair().secretKey);
data.push(validateTransaction({id:'row1',category:'Income',name:'Example salary',amount:1234,date:'2026-12-01',source:'KB'}));
await save();goView("profile");return activeProfile.receiver;});
await p.click('#syncButton');await p.waitForFunction(()=>!!activeProfile.cloud);
async function login(password){await q.fill('#loginUser','Demo');await q.fill('#loginPass',password);await q.click('#btnLogin')}
await login("wrong");await q.waitForSelector('#loginErr');assert.equal(await q.evaluate(()=>getSession()),undefined);
await login(pass);await q.waitForSelector('#dashboardPage');
assert.deepEqual(await q.evaluate(()=>[activeProfile.receiver,data[0].amount,inboxKey.length]),[key,1234,64]);
console.log('restored key, account, inbox and budget');
await q.evaluate(async()=>{data[0].amount=2222;await save();await activeProfile.syncing});
await p.evaluate(()=>scheduleCloud(activeProfile));assert.equal(await p.evaluate(()=>data[0].amount),2222);
await q.evaluate(async()=>{data[0].amount=3333;await save();await activeProfile.syncing});
await p.evaluate(async()=>{data[0].amount=4444;await save();await activeProfile.syncing});
assert.equal(await p.evaluate(()=>document.querySelector('#resolveCloud').hidden),false);
assert.equal(await p.evaluate(()=>data[0].amount),4444);
await p.click('#resolveCloud');await p.waitForFunction(()=>data[0].amount===3333);
console.log('cross device refresh and conflict checks passed');
}finally{await b.close();await mf.dispose()}
})();
