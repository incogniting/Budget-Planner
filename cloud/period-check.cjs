const {webkit}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
    const browser=await webkit.launch();
    try{
        for(const width of [390,1280]){
            const p=await browser.newPage({viewport:{width,height:844}});
            const errors=[];
            p.on("pageerror",e=>{console.log(e.message);errors.push(e.message)});
            p.setDefaultTimeout(8000);
            await p.route("**/*",r=>{
                const path=new URL(r.request().url()).pathname;
                if(path==="/vault"||path==="/inbox.php") return r.fulfill({status:401,body:"{}"});
                return r.fulfill({path:"public/"+(path.slice(1)||"index.html")});
            });
            await p.goto("https://example.org/");
            await p.focus("#loginUser");
            const top=(await p.locator("#loginUser").boundingBox()).y;
            console.log("username position",width,top);
            assert(top<345);
            await p.fill("#loginPass","temporary");
            for(const type of ["text","password"]){
                await p.click('[aria-controls="loginPass"]');
                assert.equal(await p.locator("#loginPass").getAttribute("type"),type);
            }
            await p.click("#tabRegister");
            await p.fill("#regUser","Test");
            for(const id of ["regPass","regPass2"]) await p.fill("#"+id,"temporary test 127");
            await p.click("#btnRegister");
            await p.waitForSelector("#dashboardPage");
            const result=await p.evaluate(()=>{
                data=["2025-12-09","2025-12-10","2026-01-09","2026-01-10"].map((date,i)=>({
                    date,category:"Expenses",name:"Demo"+i,amount:100*(i+1),source:i===1?"Shinhan":"Shinhan Card",id:"test"+i
                }));
                currentFilter="2025-12";
                ui("bankFilter").value="Shinhan";
                goView("analytics");
                const result=[cycleDay,reportMonth("2026-01-09"),reportMonth("2026-01-10"),reportEnd("2025-12"),
                    trendSeries(data,["2025-12"])[0].Expenses,ui("cycleInsights").children.length,ui("cashOut").textContent];
                const check=(unit,id,value,expected)=>{
                    document.querySelector('[data-grain="'+unit+'"]').click();
                    ui(id).value=value;
                    ui(id).onchange();
                    if(!ui("cashOut").textContent.includes(expected) ||
                        !ui("trendGrid").querySelector("strong").textContent.includes(expected))
                        throw Error(unit+" totals mismatch");
                };
                check("year","analysisYear","2026","700");
                check("day","analysisDay","2026-01-09","300");
                if(!ui("trendRange").textContent.startsWith("2026-01-04"))throw Error("Day range");
                document.querySelector('[data-grain="month"]').click();
                if(!ui("cashOut").textContent.includes("500"))throw Error("Month restore");
                goView("history");
                result.push(ui("historyRows").children.length);
                ui("historyDate").value="2026-01-10";ui("historyDate").onchange();
                result.push(ui("historyRows").children.length,ui("historyRows").innerText.includes("Demo3"));
                goView("home");openAccountManager();
                return result;
            });
            console.log(result);
            assert.deepEqual(result.slice(0,6),[10,"2025-12","2026-01","2026-01-09",500,3]);
            assert.match(result[6],/500/);
            assert.deepEqual(result.slice(7),[2,1,true]);
            const rect=await p.locator("#accountManager").boundingBox();
            assert(Math.abs(rect.x+rect.width/2-width/2)<3 && Math.abs(rect.y+rect.height/2-422)<3);
            await p.evaluate(async()=>{
                accountDialog.close();openSettings();
                ui("cycleDay").value="1";await saveSettingsModal();
            });
            assert.equal(await p.evaluate(()=>reportEnd("2024-02")),"2024-02-29");
            assert.deepEqual(errors,[]);
            console.log(width,"passed");
            await p.close();
        }
    }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
