const friends = (() => {
    const url=new URL(location.href);
    const valid=value=>/^[a-f0-9]{64}$/.test(value||"");
    const id=url.searchParams.get("space") || localStorage.getItem("lastSpace");
    let invite=url.hash.slice(1);
    const base="/api/"+id+"/";
    const home=location.origin+"/?space="+id;
    const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest(
        "SHA-256",new TextEncoder().encode(text)
    )),b=>b.toString(16).padStart(2,"0")).join("");
    if(valid(id)){
        history.replaceState(null,"",home);
        localStorage.setItem("lastSpace",id);
    }
    const status=document.getElementById("friendStatus");
    const register=document.getElementById("tabRegister");
    register.hidden=!valid(invite);
    if(!valid(id)){
        status.textContent="Open your private invitation or saved sign-in link to continue.";
        document.getElementById("loginForm").hidden=true;
        register.parentElement.hidden=true;
    } else if(valid(invite)){
        status.textContent="New here? Register once. Already joined? Sign in with your password.";
    } else {
        status.textContent="Private budget · Sign in with your existing account.";
    }
    const storage={
        getItem:k=>localStorage.getItem(id+"/"+k),
        setItem:(k,v)=>localStorage.setItem(id+"/"+k,v),
        removeItem:k=>localStorage.removeItem(id+"/"+k)
    };
    async function enroll(credential,profile,state){
        if(!valid(invite) || await hash(invite)!==id) throw Error("Invalid invitation");
        state.inbox={token:await hash("read/"+credential)};
        state.receiver=base64(nacl.box.keyPair().secretKey);
        const record=await persist(profile,JSON.stringify(state),true);
        await vaultRequest(credential,{action:"create",record},invite);
        invite="";
        profile.cloud=record.iv;
        storage.setItem(profile.storage,JSON.stringify({...record,cloud:record.iv}));
    }
    function setup(sender){
        const buttons={copyHome:home,copyEndpoint:location.origin+base+"inbox.php",copyAuthorization:"Bearer "+sender};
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
    return {id,base,storage,enroll,hash,setup};
})();
