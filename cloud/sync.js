// The login credential and local AES key use separate PBKDF2 domains.
async function cloudCredential(user,password){
    const key=await crypto.subtle.importKey("raw",encode(password),"PBKDF2",false,["deriveBits"]);
    const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,
        salt:encode("budget-cloud-login-v1/"+location.origin+"/"+user)},key,256);
    return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,"0")).join("");
}
async function vaultRequest(credential,body,owner){
    const headers={"Content-Type":"application/json",Authorization:"Bearer "+credential};
    if(owner) headers["X-Inbox-Read"]=owner;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
        const res=await fetch("/vault",{method:"POST",redirect:"error",cache:"no-store",credentials:"omit",
            headers,body:JSON.stringify(body),signal:controller.signal});
        if(!res.ok) throw Object.assign(Error(),{status:res.status});
        return await res.json();
    }finally{clearTimeout(timer);}
}
const cloudEl=id=>document.getElementById(id);
const cloudStatus=text=>cloudEl("syncStatus").textContent=text;
const readVault=p=>JSON.parse(localStorage.getItem(p.storage));
function startCloud(p,credential){
    p.credential=credential;
    cloudEl("syncPanel").hidden=false;
    cloudEl("syncButton").onclick=()=>{
        if(!p.cloud){
            if(!inboxKey) return cloudStatus("Connect the bell inbox here first, then enable sync.");
            if(!confirm("Use this profile as your cloud account? Your budget, saved inbox connection and private key will sync encrypted under this password. Keep your password safe.")) return;
            if(p.syncing) return;
            p.enrolling=true;
        }
        scheduleCloud(p);
    };
    cloudEl("resolveCloud").onclick=()=>{
        if(p.syncing) return;
        if(confirm("Replace this device’s unsynced changes with the cloud copy? Export your local records first. This cannot be undone.")){
            p.replace=true;
            scheduleCloud(p);
        }
    };
    if(p.cloud){
        cloudEl("syncButton").textContent="Sync now";
        scheduleCloud(p);
    }
}
function scheduleCloud(p){
    if(!p || activeProfile!==p || (!p.cloud && !p.enrolling)) return;
    if(p.syncing){p.again=true;return p.syncing;}
    p.syncing=syncProfile(p).catch(error=>{
        p.replace=false;
        if(error.status===409 && p.cloud){
            cloudEl("resolveCloud").hidden=false;
            cloudStatus("Another device also edited this budget. Local changes kept. Export JSON before loading the cloud copy.");
            showToast("Sync conflict. Check Profile.","error");
        } else {
            const message=({401:"Cloud login failed.",403:"Reconnect the inbox and try again.",
                409:"Cloud account already exists. Sign in on a fresh browser with its original login.",
                413:"Budget exceeds the cloud size limit.",429:"Too many attempts. Retry in a minute."})[error.status];
            cloudStatus((message||"Sync unavailable.")+" Local records kept.");
        }
        p.enrolling=false;
    }).finally(()=>{
        p.syncing=null;
        if(p.again){p.again=false;scheduleCloud(p);}
    });
    return p.syncing;
}
async function syncProfile(p){
    await writes;
    if(p!==activeProfile) return;
    const local=readVault(p);
    const base=local.cloud;
    const replace=p.replace;
    p.replace=false;
    if(!base && !p.enrolling) return;
    if(base!==p.cloud || local.salt!==p.salt) return cloudStatus("Profile changed in another tab. Sign in again.");
    const dirty=base!==local.iv;
    const record={salt:local.salt,iv:local.iv,body:local.body};
    const request=body=>vaultRequest(p.credential,body,body.action==="create"?inboxKey:null);
    cloudStatus("Syncing…");
    let result;
    if(!base || dirty && !replace){
        try{ result=await request({action:base?"write":"create",base,record}); }
        catch(error){
            // A response may have been lost after the write committed.
            if(error.status!==409) throw error;
            const check=await request({action:"read",base:local.iv});
            if(!check.current) throw error;
            result=check;
        }
    } else result=await request({action:"read",base:replace?undefined:base});
    if(p!==activeProfile) return;
    if(result.record){
        const next=result.record;
        if(next.salt!==p.salt) throw Error();
        const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(next.iv)},p.key,decode(next.body));
        const state=JSON.parse(new TextDecoder().decode(bytes));
        if(p!==activeProfile || pendingWrites || readVault(p).iv!==local.iv) return;
        if(inboxBusy || document.querySelector("dialog[open],.overlay.open") ||
            document.activeElement?.matches("input,textarea,select")){
            return cloudStatus("Update waiting. Finish editing and tap Sync now.");
        }
        localStorage.setItem(p.storage,JSON.stringify({...next,cloud:next.iv}));
        p.cloud=next.iv;
        p.inbox=state.inbox;
        p.receiver=state.receiver;
        restoreState(state);
        render();renderSavingsGoals();
        if(inboxKey!==(p.inbox?.token||"")){
            inboxKey="";
            inboxField("connectInbox").hidden=false;
            inboxField("inboxOptions").hidden=true;
            reviewForm.hidden=true;
            startInbox();
        }
    }else if(result.current && dirty){
        const latest=readVault(p);
        if(latest.cloud!==base) return cloudStatus("Another tab synced. Sign in again.");
        latest.cloud=local.iv;
        localStorage.setItem(p.storage,JSON.stringify(latest));
        p.cloud=local.iv;
        if(latest.iv!==local.iv) p.again=true;
    }else if(!result.current) throw Error();
    p.enrolling=false;
    cloudEl("syncButton").textContent="Sync now";
    cloudEl("resolveCloud").hidden=true;
    cloudStatus("Synced · "+new Date().toLocaleTimeString());
}
function refreshCloud(){
    if(activeProfile?.cloud && !document.hidden && !activeProfile.syncing && cloudEl("resolveCloud").hidden) scheduleCloud(activeProfile);
}
async function cloudSaved(){
    const p=activeProfile;
    if(!p?.cloud) return !!p;
    if(p.syncing) await p.syncing;
    return activeProfile===p && !pendingWrites && readVault(p).iv===p.cloud;
}
setInterval(refreshCloud,30000);
window.addEventListener("online",refreshCloud);
document.addEventListener("visibilitychange",refreshCloud);
