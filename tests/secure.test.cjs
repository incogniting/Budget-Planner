const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");

test("offline sender opens only with the receiver key and authentic ciphertext",async()=>{
    const env=()=>vm.createContext({crypto:require("node:crypto").webcrypto,TextEncoder,TextDecoder,btoa,atob});
    const app=env(), phone=env();
    vm.runInContext('self=globalThis',app);
    vm.runInContext('self=globalThis',phone);
    const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
    const library=read("nacl-fast.min.js");
    const rules=read("cloud/alerts.mjs").replaceAll("export function","function");
    app.alertRules=rules;
    vm.runInContext(library+"\n"+rules+"\n"+read("secure.js").replace("/*LIBRARY*/null",()=>JSON.stringify(library)),app);
    vm.runInContext("const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))",app);
    const pair=app.nacl.box.keyPair();
    const script=app.makeSender(Buffer.from(pair.publicKey).toString("base64"));
    const key=Buffer.from(pair.secretKey).toString("base64");
    assert.ok(!script.includes(key));
    let sealed;
    const run=new Function("WebView","args","Script","return (async()=>{"+script+"})()");
    await run(class {loadHTML(){} evaluateJavaScript(code){return vm.runInContext(code,phone)}},
        {shortcutParameter:"SOL Global\n360,000원\n이체"},
        {setShortcutOutput:value=>sealed=value,complete(){}});
    assert.equal(sealed.length,443);
    const rule={bank:"Shinhan",amount:360000,day:15,window:31};
    assert.equal(app.unsealAlert({sealed},key,rule).rentCandidate,true);
    assert.throws(()=>app.unsealAlert({sealed},Buffer.alloc(32).toString("base64")));
    const altered=sealed.slice(0,120)+(sealed[120]==="A"?"B":"A")+sealed.slice(121);
    assert.throws(()=>app.unsealAlert({sealed:altered},key));
});
