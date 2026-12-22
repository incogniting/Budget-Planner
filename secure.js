// The cloud build embeds the pinned TweetNaCl distribution for offline Scriptable use.
const senderLibrary = /*LIBRARY*/null;
function sealAlert(text,recipient) {
    const parts=text.trim().split(/\r?\n/).map(s=>s.trim());
    if(parts.length<2 || parts.length>3) throw Error("Expected bank, amount and optional type on separate lines");
    const input={source:parts[0],amount:parts[1]};
    if(parts[2]) input.type=parts[2];
    if(!clean(input)) throw Error("Check bank, KRW amount and transaction keyword");
    const message=new TextEncoder().encode(JSON.stringify({input,time:Date.now()}));
    if(message.length>256) throw Error("Alert too long");
    const padded=new Uint8Array(256);
    padded.set(message);
    const pair=nacl.box.keyPair(), nonce=nacl.randomBytes(24);
    const key=Uint8Array.from(atob(recipient),c=>c.charCodeAt(0));
    const cipher=nacl.box(padded,nonce,key,pair.secretKey);
    return "BP1"+btoa(String.fromCharCode(...pair.publicKey,...nonce,...cipher));
}
function makeSender(publicKey){
    const source=senderLibrary+"\n"+alertRules+"\n"+sealAlert.toString();
    return `// Budget Planner — offline sender, contains only a public key
const text=args.shortcutParameter;
if(typeof text!=="string") throw Error("Pass Text from Shortcuts");
const page=new WebView();
await page.loadHTML("<html><body></body></html>");
const code=${JSON.stringify(source)}+"\\nsealAlert("+JSON.stringify(text)+",'${publicKey}')";
const result=await page.evaluateJavaScript(code);
if(typeof result!=="string" || result.length!==443 || !result.startsWith("BP1")) throw Error("Encryption failed");
Script.setShortcutOutput(result);
Script.complete();`;
}
function unsealAlert(row,secret,rule){
    const packet=decode(row.sealed.slice(3));
    if(!row.sealed.startsWith("BP1") || packet.length!==328) throw Error();
    const plain=nacl.box.open(packet.slice(56),packet.slice(32,56),packet.slice(0,32),decode(secret));
    if(!plain) throw Error();
    const {input,time}=JSON.parse(new TextDecoder().decode(plain).replace(/\0+$/,""));
    const item=clean(input);
    if(!item || !Number.isSafeInteger(time) || Math.abs(Date.now()-time)>25*3600000) throw Error();
    item.date=new Date(time+9*3600000).toISOString().slice(0,10);
    return {...item,id:row.id,encrypted:true,rentCandidate:rentMatch(item,rule)};
}
function setupEncryption(required,verified,locked){
    const el=id=>document.getElementById(id);
    el("encryptionSetup").hidden=false;
    el("secureState").textContent=(required?"Encrypted submissions required.":"Older shortcuts are still accepted.")+
        (locked?" Some alerts could not be opened. Use the original device and profile.":"");
    el("requireEncryption").hidden=required || !verified;
    el("prepareKey").hidden=!!activeProfile.receiver;
    el("copySender").hidden=!activeProfile.receiver;
    el("prepareKey").onclick=()=>runInbox(async()=>{
        const profile=activeProfile;
        if(!profile || profile.receiver) return;
        profile.receiver=base64(nacl.box.keyPair().secretKey);
        if(await save()===false){delete profile.receiver;return;}
        if(activeProfile===profile) setupEncryption(required,verified,locked);
    });
    el("copySender").onclick=async()=>{
        const key=nacl.box.keyPair.fromSecretKey(decode(activeProfile.receiver)).publicKey;
        try {
            await navigator.clipboard.writeText(makeSender(base64(key)));
            el("setupInfo").textContent="Copied. Paste into a new Scriptable script named Budget Seal. Pass three lines of Text (bank, amount, type). Send only its output as sealed.";
        } catch {el("setupInfo").textContent="Allow clipboard access and try again.";}
    };
    el("requireEncryption").onclick=()=>runInbox(async()=>{
        if(!verified || !confirm("Block older shortcuts permanently? Update every sender first. Existing alerts stay available.")) return;
        await inboxRequest("requireEncrypted");
        await loadCapture();
    });
}
