const friends = (() => {
    let id, proof;
    const home=location.origin+"/";
    const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest(
        "SHA-256",new TextEncoder().encode(text)
    )),b=>b.toString(16).padStart(2,"0")).join("");
    document.getElementById("friendStatus").textContent=
        "Create a private account or sign in with your username. Save your password. It cannot be reset.";
    async function select(user){
        proof=await hash("account/v1/"+user);
        id=await hash(proof);
    }
    const storage={
        key:k=>(k==="bp_users" || k==="bp_login_attempts" || k==="bp_lock_until" ? "device" : id || "guest")+"/"+k,
        getItem(k){return localStorage.getItem(this.key(k))},
        setItem(k,v){localStorage.setItem(this.key(k),v)},
        removeItem(k){localStorage.removeItem(this.key(k))}
    };
    async function enroll(credential,profile,state){
        state.inbox={token:await hash("read/"+credential)};
        state.receiver=base64(nacl.box.keyPair().secretKey);
        const record=await persist(profile,JSON.stringify(state),true);
        await vaultRequest(credential,{action:"create",record},proof);

        profile.cloud=record.iv;
        storage.setItem(profile.storage,JSON.stringify({...record,cloud:record.iv}));
    }
    function setup(sender){
        const buttons={copyHome:home,copyEndpoint:location.origin+"/api/"+id+"/"+"inbox.php",copyAuthorization:"Bearer "+sender};
        for(const [name,value] of Object.entries(buttons)){
            document.getElementById(name).onclick=async()=>{
                const info=document.getElementById("friendInfo");
                try {
                    await navigator.clipboard.writeText(value);
                    info.textContent=name==="copyAuthorization"?"Authorization copied. Paste only in your own Shortcut.":"Link copied.";
                } catch { info.textContent="Allow clipboard access and try again."; }
            };
        }
    }
    return {select,get id(){return id},get base(){return "/api/"+id+"/"},storage,enroll,hash,setup};
})();
