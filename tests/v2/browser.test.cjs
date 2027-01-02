const {test}=require('node:test');const assert=require('node:assert/strict');const http=require('node:http');const fs=require('node:fs');const path=require('node:path');const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4'};
async function server(){const s=http.createServer((req,res)=>{try{let rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(rel.endsWith('/'))rel+='index.html';const f=path.resolve(root,'.'+rel);if(!f.startsWith(root+path.sep))throw Error('outside');res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch(e){res.writeHead(404);res.end();}});await new Promise(r=>s.listen(0,'127.0.0.1',r));return {s,url:'http://127.0.0.1:'+s.address().port};}
const saves=(p,db)=>p.evaluate(db=>new Promise((resolve,reject)=>{let q=indexedDB.open(db,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{let d=q.result;let r=d.transaction('slots','readonly').objectStore('slots').getAll();r.onsuccess=()=>{d.close();resolve(r.result)};r.onerror=()=>reject(r.error)}}),db);
async function boot(p,url,lang='fr'){await p.goto(url);await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);if(await p.locator('#belimonLanguageGate').isVisible()){await p.locator(`#belimonLanguageGate [data-belimon-lang=${lang}]`).click();await p.waitForFunction(l=>document.documentElement.lang===l,lang);if(await p.locator('#belimonVersionGate').isVisible()){const target=url.includes('/v2/')?'2':'1';await p.locator(`[data-belimon-edition="${target}"]`).click();await p.locator('#homeScreen').waitFor({state:'visible'});}}}
async function openSaves(p){await p.locator('#homeScreen').waitFor({state:'visible'});await p.locator('#loadGameBtn').click();await p.locator('#menuScreen').waitFor({state:'visible'});}
async function create(p,name,id){await p.locator('#newGameBtn').click();await p.locator('#partyName').fill(name);await p.locator('#playerName').fill('Testeur');await p.locator(`[data-class-id=${id}]`).click();await p.locator('#createForm [type=submit]').click();await p.locator('#playScreen').waitFor({state:'visible'});}
async function seed(p,slot){await p.locator('#pasteBtn').click();await p.locator('#pasteInput').fill(JSON.stringify(slot));await p.locator('#pasteConfirm').click();await p.locator('#pastePanel').waitFor({state:'hidden'});}
async function openCommands(p,menu){
 const target=menu==='combat'?'#commandCombatBtn':'#commandMiscBtn';
 const visible=menu==='combat'?'[data-combat-action=defend]':'#switchFighterBtn';
 if(await p.locator(visible).isVisible())return;
 if(await p.locator('#commandReturnBtn').isVisible())await p.locator('#commandReturnBtn').click();
 await p.locator(target).click();
}
const db1='tour_des_waifus_sauvegardes_v1',db2='belimon_v2_saves';
test('V1 and V2 independent saves, level-up, portrait, English UI, guide and reload',{timeout:90000},async()=>{const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];const missing=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
 await boot(p,url+'/');await create(p,'Original V1','epeiste');await p.locator('#menuBtn').click();await p.locator('#homeScreen').waitFor({state:'visible'});const old=(await saves(p,db1))[0];assert.equal(old.data.waifus[0].rank,'E');
 await p.locator('#homeQuitBtn').click();await p.locator('[data-belimon-edition="2"]').click();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await p.locator('#homeScreen').waitFor({state:'visible'});assert.equal((await saves(p,db2)).length,0);
 await create(p,'Nouvelle aventure','griffeuse');const v2=(await saves(p,db2))[0];let hero=v2.data.waifus[0];assert.equal(hero.level,1);assert.equal(hero.xp,0);assert.equal(hero.rank,undefined);assert.equal(hero.morph,undefined);assert.deepEqual(hero.stats,{force:12,rapidite:18,constitution:6});assert.equal(hero.maxHp,66);assert.match(await p.locator('#heroRank').innerText(),/Niv\. 1/);const portrait=await p.locator('#activePortrait').getAttribute('src');assert.ok(portrait.includes('griffeuse'));
 assert.equal(await p.locator('.portrait-frame').first().evaluate(e=>getComputedStyle(e).aspectRatio),'3 / 4');assert.ok(await p.locator('#homeCard').isVisible());
 await p.locator('#menuBtn').click();await openSaves(p);const f=JSON.parse(JSON.stringify(v2));f.id='test-level-up';f.label='Progression Test';f.data.food.small=22;f.data.waifus[0].hp=33;await seed(p,f);assert.equal((await saves(p,db2)).length,2);
 const card=p.locator('.save-card').filter({hasText:'Progression Test'});await card.locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});await p.locator('#tabWaifus').click();await p.locator('.owned-card').first().click();await p.locator('#waifuDetailOverlay').waitFor({state:'visible'});await p.locator('#feedQuantity').fill('22');await p.locator('#feedConfirm').click();await p.waitForFunction(()=>document.querySelector('#detailMeta')?.textContent.includes('Niveau 2'));
 const after=(await saves(p,db2)).find(x=>x.label==='Progression Test (import)');hero=after.data.waifus[0];assert.equal(hero.level,2);assert.equal(hero.xp,0);assert.equal(hero.hp,88);assert.equal(hero.maxHp,88);assert.equal(after.data.food.small,18);assert.equal(await p.locator('#detailPortrait').getAttribute('src'),portrait);assert.equal(await p.locator('#detailEvolutionText').innerText(),'0 / 50');assert.equal(await p.locator('#morphOverlay').count(),0);
 await p.locator('#detailClose').click();await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');await p.locator('.owned-card').first().click();assert.match(await p.locator('#detailMeta').innerText(),/Level 2/);await p.locator('#detailClose').click();await p.locator('#openGuideBtn').click();assert.equal(await p.locator('.guide-archetype-card').count(),6);assert.equal(await p.locator('[data-guide-tab=morphologies]').count(),0);await p.locator('[data-guide-tab=competences]').click();assert.equal(await p.locator('.guide-skill-card').count(),26);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);assert.match(await p.locator('#saveList').innerText(),/Progression Test/);assert.deepEqual((await saves(p,db1))[0],old);assert.equal((await saves(p,db2)).find(x=>x.label==='Progression Test (import)').data.waifus[0].level,2);assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await b.close();await new Promise(r=>s.close(r));}});
test('real level-100 fighter wins floor 10, 8 steaks credited once; capture strips post-100 bonus',{timeout:90000},async()=>{const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await b.newPage({viewport:{width:1440,height:950}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>0.01;});
 await boot(p,url+'/v2/','en');await create(p,'Starting','epeiste');await p.locator('#menuBtn').click();await openSaves(p);const seed0=(await saves(p,db2))[0];const high=JSON.parse(JSON.stringify(seed0));high.label='Floor ten';Object.assign(high.data.waifus[0],{level:100,xp:0,stats:{force:612,rapidite:204,constitution:408},maxHp:2448,hp:2448});high.data.tower.floor=10;high.data.tower.record=10;
 await seed(p,high);await p.locator('.save-card').filter({hasText:'Floor ten'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'visible'});assert.equal(await p.locator('#announcementTitle').innerText(),'BATTLE');await p.locator('#eventAnnouncement').waitFor({state:'hidden'});
 let slot=(await saves(p,db2)).find(x=>x.label==='Floor ten (import)');assert.equal(slot.data.tower.event.enemy.level,4);assert.equal(slot.data.tower.event.enemy.rank,undefined);assert.equal(slot.data.tower.event.enemy.maxHp,144);assert.match(await p.locator('#eventRank').innerText(),/Lv\. 4/);
 await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});await openCommands(p,'combat');await p.locator('[data-combat-action=heavy]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});slot=(await saves(p,db2)).find(x=>x.label==='Floor ten (import)');assert.equal(slot.data.tower.event.state,'won');assert.equal(slot.data.tower.event.reward.food.small,8);assert.equal(slot.data.food.small,8);assert.equal(slot.data.tower.event.enemy.hp,0);await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Floor ten'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});assert.equal((await saves(p,db2)).find(x=>x.label==='Floor ten (import)').data.food.small,8);if(await p.locator('#eventResultOverlay').isVisible()){await p.locator('#eventResultClose').click();await p.locator('#eventResultOverlay').waitFor({state:'hidden'});}await p.locator('#menuBtn').click();await openSaves(p);
 const cap=JSON.parse(JSON.stringify(high));cap.label='Floor 120';cap.data.tower.floor=120;cap.data.tower.record=120;await seed(p,cap);await p.locator('.save-card').filter({hasText:'Floor 120'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'visible'});await p.locator('#eventAnnouncement').waitFor({state:'hidden'});
 slot=(await saves(p,db2)).find(x=>x.label==='Floor 120 (import)');assert.equal(slot.data.tower.event.enemy.level,37);assert.equal(slot.data.tower.event.enemy.towerStatBonus,10);assert.deepEqual(slot.data.tower.event.enemy.stats,{force:244,rapidite:88,constitution:166});await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});await openCommands(p,'misc');await p.locator('[data-combat-action=capture]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});slot=(await saves(p,db2)).find(x=>x.label==='Floor 120 (import)');assert.equal(slot.data.tower.event.state,'captured');assert.equal(slot.data.waifus.length,2);const captive=slot.data.waifus[1];assert.equal(captive.level,37);assert.equal(captive.xp,0);assert.equal(captive.towerStatBonus,undefined);assert.deepEqual(captive.stats,{force:234,rapidite:78,constitution:156});assert.equal(slot.data.food.small,0);assert.deepEqual(errors,[]);
}finally{await b.close();await new Promise(r=>s.close(r));}});
test('new mage and witch stats; legacy local, IndexedDB and imported saves load with preserved HP',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Mage test','archere_arcanique');
  let mage=(await saves(p,db2))[0];assert.deepEqual(mage.data.waifus[0].stats,{force:18,rapidite:6,constitution:12});assert.equal(mage.data.waifus[0].maxHp,60);
  // Célia is no longer a starter; a pre-existing owned witch is still valid.
  let witch=structuredClone(mage);witch.data.waifus[0].classId='occultiste';
  await p.locator('#menuBtn').click();await p.locator('#homeScreen').waitFor({state:'visible'});
  mage=JSON.parse(JSON.stringify(mage));witch=JSON.parse(JSON.stringify(witch));
  const local={...mage,id:'legacy-local',label:'Legacy local'};
  Object.assign(local.data.waifus[0],{stats:{force:24,rapidite:6,constitution:6},hp:31,xp:75});
  const remote={...witch,id:'legacy-db',label:'Legacy DB'};
  Object.assign(remote.data.waifus[0],{stats:{force:6,rapidite:18,constitution:12},hp:37,xp:65});
  await p.evaluate(({local,remote,db2})=>new Promise((resolve,reject)=>{
   localStorage.setItem('belimon_v2_slot_'+local.id,JSON.stringify(local));
   const q=indexedDB.open(db2,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result;const tx=d.transaction('slots','readwrite');tx.objectStore('slots').put(remote);tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error);};
  }),{local,remote,db2});
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
  assert.match(await p.locator('#saveList').innerText(),/Legacy local/);assert.match(await p.locator('#saveList').innerText(),/Legacy DB/);
  const localData=await p.evaluate(()=>JSON.parse(localStorage.getItem('belimon_v2_slot_legacy-local')));
  const remoteData=await p.evaluate(()=>JSON.parse(localStorage.getItem('belimon_v2_slot_legacy-db')));
  for(const [slot,hp,xp] of [[localData,31,75],[remoteData,37,65]]){
   assert.deepEqual(slot.data.waifus[0].stats,{force:18,rapidite:6,constitution:12});assert.equal(slot.data.waifus[0].hp,hp);assert.equal(slot.data.waifus[0].xp,xp);
  }
  await seed(p,local);const imported=(await saves(p,db2)).find(x=>x.label==='Legacy local (import)');assert.deepEqual(imported.data.waifus[0].stats,{force:18,rapidite:6,constitution:12});assert.equal(imported.data.waifus[0].hp,31);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Série 3: new portraits, Second Helping battle, floor-one capture and save reload',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
  await boot(p,url+'/v2/','en');await create(p,'Série 3 source','epeiste');await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  assert.equal(await p.locator('.guide-skill-card').count(),26);for(const n of ['Mei','Na-eun','Olivia','Paloma','Quintina','Rina','Sabrina','Tamara','Ursula','Valentina','Cursed Feast','Appetite Suppressant','Meteor Burger','Knife Strike','Fork Strike','Slow Digestion','Skewer','Indigestion','Hearty Meal','Freeloader','Steam Veil','Lid','Sea Urchin','Voracity','Detox','Second Helping','Restoration','Snack Attack','Scalding Plate','Ravenous Hunger','Mist Clone'])assert.match(await p.locator('#guideContent').innerText(),new RegExp(n,"i"));
  await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0];const fixture=JSON.parse(JSON.stringify(base));fixture.label='Mei floor one';
  Object.assign(fixture.data.waifus[0],{classId:'mei',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{id:'rina-floor-one',classId:'rina',level:1,stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,energy:100,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Mei floor one'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});
  assert.match(await p.locator('#activePortrait').getAttribute('src'),/mei\.png/);await p.evaluate(()=>{Math.random=()=>.99});
  await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});await openCommands(p,'combat');assert.equal(await p.locator('#specialActionName').innerText(),'Second Helping');
  await openCommands(p,'combat');await p.locator('[data-combat-action=special]').click();for(let attempt=0;attempt<100;attempt++){if((await saves(p,db2)).find(x=>x.label==='Mei floor one (import)')?.data.tower.combat?.turn===1)break;await new Promise(r=>setTimeout(r,200));}
  let slot=(await saves(p,db2)).find(x=>x.label==='Mei floor one (import)');assert.equal(slot.data.tower.combat.turn,1);assert.equal(slot.data.tower.combat.effects.enemy.ruptureMark,true);
  await p.evaluate(()=>{Math.random=()=>.01});await openCommands(p,'misc');await p.locator('[data-combat-action=capture]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
  slot=(await saves(p,db2)).find(x=>x.label==='Mei floor one (import)');assert.equal(slot.data.tower.event.state,'captured');assert.equal(slot.data.tower.combat.turnReport.player.action,'Capture');assert.equal(slot.data.tower.combat.turnReport.enemy.action,'Aucune action');assert.equal(slot.data.waifus[1].classId,'rina');assert.equal(slot.data.waifus[1].level,1);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);assert.equal((await saves(p,db2)).find(x=>x.label==='Mei floor one (import)').data.waifus.length,2);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('voluntary relay: unlimited free switches before action, live clock, owned effects, quota, reload and timeout',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.2;});
  await boot(p,url+'/v2/','en');await create(p,'Relay source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0];const fixture=JSON.parse(JSON.stringify(base));fixture.label='Relay test';
  const createHero=(classId,id,hp,maxHp,stats,energy=100)=>({classId,id,level:1,xp:0,hp,maxHp,stats,energy,injuredUntil:0});
  fixture.data.waifus=[createHero('griffeuse','a',40,66,{force:12,rapidite:18,constitution:6},70),createHero('epeiste','b',72,72,{force:18,rapidite:6,constitution:12}),createHero('occultiste','c',60,60,{force:18,rapidite:6,constitution:12}),createHero('bagarreuse','d',96,96,{force:12,rapidite:6,constitution:18})];fixture.data.activeWaifuId='a';
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...createHero('epeiste','opponent',72,72,{force:18,rapidite:6,constitution:12}),towerStatBonus:0}};
  fixture.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:['a'],knockedOutIds:[],effects:{player:{ruptureMark:true,siphon:{expiresTurn:5,nextTickAt:0}},enemy:{}}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Relay test'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Relay test (import)');
  const waitSave=async (predicate,label)=>{for(let i=0;i<100;i++){const slot=await read();if(slot?.data.tower.combat&&predicate(slot.data))return slot;await new Promise(r=>setTimeout(r,100));}assert.fail('Timeout '+label);};
  const turnSeconds=async()=>Number((await p.locator('#combatTimer').innerText()).match(/\d+/)[0]);
  const pick=async id=>{await openCommands(p,'misc');await p.locator('#switchFighterBtn').click();await p.locator('[data-fighter-hero-id='+id+']').click();return waitSave(d=>d.activeWaifuId===id,'switch to '+id);};
  await openCommands(p,'misc');assert.match(await p.locator('#switchFighterBtn').innerText(),/Switch fighter/i);
  await p.waitForFunction(()=>Number(document.querySelector('#combatTimer').textContent.match(/\d+/)[0])<=12);
  const oldSeconds=await turnSeconds();
  await p.locator('#switchFighterBtn').click();assert.equal(await p.locator('#fighterGrid [data-fighter-hero-id]').count(),3);
  // Leaving the selector open does not pause the clock or restart a timed effect.
  await p.waitForFunction(seconds=>Number(document.querySelector('#combatTimer').textContent.match(/\d+/)[0])<seconds,oldSeconds,{timeout:2500});
  assert.match(await p.locator('#fighterHelp').innerText(),/no turn|without using a turn/i);
  assert.ok(await p.locator('#fighterTurnTimer').isVisible());
  // An underlying control (e.g. keyboard focus escapes the modal) cannot
  // commit a combat action or enable AUTO while fighter selection is in progress.
  await p.evaluate(()=>{document.querySelector('[data-combat-action=light]').click();document.querySelector('#combatAutoButton').click();});
  await new Promise(r=>setTimeout(r,200));
  const beforeSwitch=await read();assert.equal(beforeSwitch.data.tower.combat.turn,0);assert.notEqual(beforeSwitch.data.autoCombat,true);
  // Enemy has already decided with Math.random=.2. A new random stream
  // would pick defence if the relay incorrectly restarted the decision.
  await p.evaluate(()=>{Math.random=()=>.99;});
  await p.locator('[data-fighter-hero-id=b]').click();let slot=await waitSave(d=>d.activeWaifuId==='b','switch B');
  assert.equal(slot.data.tower.combat.turn,0);assert.equal(slot.data.waifus[0].hp,40);assert.equal(slot.data.waifus[1].hp,72);assert.equal(slot.data.waifus[1].energy,100);assert.equal(slot.data.tower.event.enemy.hp,72);assert.equal(slot.data.tower.event.enemy.energy,100);
  assert.equal(slot.data.tower.combat.effects.player.ruptureMark,false);assert.equal(slot.data.tower.combat.reserveEffects.find(x=>x.heroId==='a').effect.ruptureMark,true);
  assert.ok(await turnSeconds()<oldSeconds,'the clock must not restart after a voluntary switch');
  const firstEnergy=slot.data.waifus[0].energy;
  await openCommands(p,'misc');await p.locator('#switchFighterBtn').click();assert.match(await p.locator('[data-fighter-hero-id=a]').innerText(),/Marked/i);await p.locator('[data-fighter-hero-id=c]').click();
  slot=await waitSave(d=>d.activeWaifuId==='c','switch C');assert.equal(slot.data.tower.combat.turn,0);
  assert.deepEqual(slot.data.tower.combat.usedHeroIds,['a','b','c']);
  slot=await pick('b');assert.equal(slot.data.tower.combat.turn,0);
  slot=await pick('a');assert.equal(slot.data.tower.combat.turn,0);
  assert.equal(slot.data.tower.combat.effects.player.ruptureMark,true);assert.ok(slot.data.waifus[0].energy<=firstEnergy);
  assert.ok(await turnSeconds()<oldSeconds);
  // The actual action is still available and resolves exactly one combat turn.
  await openCommands(p,'combat');await p.locator('[data-combat-action=light]').click();slot=await waitSave(d=>d.tower.combat.turn===1,'first real action');
  assert.equal(slot.data.tower.combat.lastAction,'light');assert.equal(slot.data.tower.combat.lastEnemyAction,'light');assert.equal(slot.data.tower.combat.turnReport.player.action,'Attaque légère');
  assert.equal(slot.data.waifus[1].hp,72);assert.equal(slot.data.waifus[1].energy,100);
  assert.ok(slot.data.waifus[0].energy<firstEnergy,'timed reserve siphon and own attack must consume energy');
  // The same old-style save can be reloaded with its participant quota and effects.
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Relay test'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await openCommands(p,'misc');await p.locator('#switchFighterBtn').click();assert.equal(await p.locator('[data-fighter-hero-id=d]').count(),0);assert.equal(await p.locator('#fighterGrid [data-fighter-hero-id]').count(),2);await p.locator('[data-fighter-hero-id=b]').click();slot=await waitSave(d=>d.activeWaifuId==='b','switch after reload');
  assert.equal(slot.data.tower.combat.turn,1);assert.deepEqual(slot.data.tower.combat.usedHeroIds,['a','b','c']);
  // Expiry while the picker is open must close it, skip the action, not switch to a stale fighter.
  await p.locator('#switchFighterBtn').click();
  await p.evaluate(()=>{const now=Date.now.bind(Date);Date.now=()=>now()+16000;document.querySelector('[data-fighter-hero-id=c]').click();});
  await p.locator('#fighterOverlay').waitFor({state:'hidden',timeout:10000});
  slot=await waitSave(d=>d.tower.combat.turn===2,'timeout through modal');assert.equal(slot.data.activeWaifuId,'b');assert.equal(slot.data.tower.combat.lastAction,'idle');
  assert.ok(!slot.data.tower.event.reward);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('KO relay can re-enter an already engaged living fighter at the limit, no extra turn',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.2;});
  await boot(p,url+'/v2/');await create(p,'KO source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=JSON.parse(JSON.stringify((await saves(p,db2))[0]));fixture.label='KO relay test';
  const h=(classId,id,hp,maxHp,stats)=>({classId,id,level:1,xp:0,hp,maxHp,stats,energy:100,injuredUntil:0});
  fixture.data.waifus=[h('griffeuse','a',40,66,{force:12,rapidite:18,constitution:6}),h('epeiste','b',0,72,{force:18,rapidite:6,constitution:12}),h('occultiste','c',1,60,{force:18,rapidite:6,constitution:12}),h('bagarreuse','d',96,96,{force:12,rapidite:6,constitution:18})];fixture.data.activeWaifuId='c';
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...h('epeiste','opponent',72,72,{force:18,rapidite:6,constitution:12}),towerStatBonus:0}};
  fixture.data.tower.combat={turn:2,lastMessage:'Combat en cours',usedHeroIds:['a','b','c'],knockedOutIds:['b'],effects:{player:{},enemy:{}},reserveEffects:[{heroId:'a',effect:{ruptureMark:true}},{heroId:'b',effect:{}}]};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'KO relay test'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await openCommands(p,'combat');await p.locator('[data-combat-action=defend]').click();await p.locator('#relayOverlay').waitFor({state:'visible',timeout:20000});assert.equal(await p.locator('#relayGrid button').count(),1);assert.equal(await p.locator('#relayGrid button').first().getAttribute('data-relay-hero-id'),'a');
  await p.locator('[data-relay-hero-id=a]').click();await p.locator('#relayOverlay').waitFor({state:'hidden'});const slot=(await saves(p,db2)).find(x=>x.label==='KO relay test (import)');
  assert.equal(slot.data.activeWaifuId,'a');assert.match(slot.data.tower.combat.turnReport.player.lines.join(' '),/entre dans le combat/);assert.equal(slot.data.waifus[0].hp,40);assert.equal(slot.data.tower.combat.turn,3);assert.equal(slot.data.tower.combat.effects.player.ruptureMark,true);assert.deepEqual(slot.data.tower.combat.usedHeroIds,['a','b','c']);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('combat submenus replace buttons, persist across turns and keep AUTO accessible from main menu',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.2;});
  await boot(p,url+'/v2/','en');await create(p,'Menu source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=JSON.parse(JSON.stringify((await saves(p,db2))[0]));fixture.label='Menu test';
  const h=fixture.data.waifus[0];fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...h,id:'enemy',classId:'epeiste',towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Menu test'}).locator('.save-controls button').first().click();await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const buttons=()=>p.locator('#combatActionsGrid button:visible').count();
  assert.equal(await buttons(),3);assert.ok(await p.locator('#combatAutoButton').isVisible());assert.match(await p.locator('#commandCombatBtn').innerText(),/Combat/i);
  await p.locator('#commandCombatBtn').click();assert.equal(await buttons(),5);assert.equal(await p.locator('#captureActionButton').isVisible(),false);assert.equal(await p.locator('#combatAutoButton').isVisible(),false);
  await p.locator('#commandReturnBtn').click();assert.equal(await buttons(),3);await p.locator('#commandMiscBtn').click();assert.equal(await buttons(),3);assert.equal(await p.locator('[data-combat-action=defend]').isVisible(),false);assert.ok(await p.locator('#captureActionButton').isVisible());assert.ok(await p.locator('#switchFighterBtn').isVisible());
  await p.locator('#commandReturnBtn').click();await p.locator('#commandCombatBtn').click();await p.locator('[data-combat-action=defend]').click();
  let slot;for(let i=0;i<100;i++){slot=(await saves(p,db2)).find(x=>x.label==='Menu test (import)');if(slot.data.tower.combat?.turn===1)break;await new Promise(r=>setTimeout(r,200));}
  assert.equal(slot.data.tower.combat.turn,1);assert.equal(await buttons(),5);assert.ok(await p.locator('[data-combat-action=defend]').isVisible());
  await p.locator('#commandReturnBtn').click();assert.ok(await p.locator('#combatAutoButton').isVisible());await p.locator('#combatAutoButton').click();await p.waitForFunction(()=>document.querySelector('#combatAutoButton')?.getAttribute('aria-pressed')==='true');assert.equal(await buttons(),3);assert.ok(await p.locator('#commandCombatBtn').isDisabled());assert.ok(await p.locator('#commandMiscBtn').isDisabled());await p.locator('#combatAutoButton').click();await p.waitForFunction(()=>document.querySelector('#combatAutoButton')?.getAttribute('aria-pressed')==='false');assert.ok(await p.locator('#commandCombatBtn').isEnabled());assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Renaissance: old save, cancel, atomic reset, step thresholds, bilingual mobile UI and unmultiplied potion chest', {timeout:90000}, async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.7;});
  await boot(p,url+'/v2/','en');await create(p,'Renaissance source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Prestige old';
  delete fixture.data.renaissances;fixture.data.tower.floor=20;fixture.data.tower.record=70;
  Object.assign(fixture.data.waifus[0],{nickname:'Ari',level:10,xp:50,stats:{force:48,rapidite:72,constitution:24},maxHp:264,hp:10,energy:12});
  fixture.data.waifus.push({id:'second',classId:'epeiste',level:2,xp:10,stats:{force:24,rapidite:8,constitution:16},maxHp:96,hp:0,energy:1,injuredUntil:0});
  fixture.data.food={small:99,large:33};fixture.data.bonuses={force:3,rapidite:2,constitution:1};fixture.data.potions={petite:5,grande:3,supreme:1};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Prestige old'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Prestige old (import)');
  await p.locator('#tabRenaissance').click();assert.match(await p.locator('#paneRenaissance').innerText(),/Current gains/);assert.equal(await p.locator('#renaissanceCurrent').innerText(),'×1');assert.equal(await p.locator('#renaissanceRequired').innerText(),'20');assert.equal(await p.locator('#renaissanceBtn').isEnabled(),true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.locator('#renaissanceBtn').click();await p.locator('#confirmOverlay').waitFor({state:'visible'});assert.match(await p.locator('#confirmMessage').innerText(),/steaks/i);await p.locator('#confirmCancel').click();assert.equal((await read()).data.food.small,99);
  await p.locator('#renaissanceBtn').click();await p.locator('#confirmAccept').click();await p.waitForFunction(()=>document.querySelector('#renaissanceCurrent')?.textContent==='×2');
  let slot=await read();assert.equal(slot.data.renaissances,1);assert.deepEqual(slot.data.food,{small:0,large:0});assert.deepEqual(slot.data.potions,fixture.data.potions);assert.deepEqual(slot.data.bonuses,fixture.data.bonuses);assert.equal(slot.data.tower.floor,1);assert.equal(slot.data.tower.record,1);assert.equal(slot.data.waifus.length,2);assert.equal(slot.data.waifus[0].nickname,'Ari');assert.ok(slot.data.waifus.every(h=>h.level===1&&h.xp===0&&h.hp===h.maxHp&&h.energy===100));
  assert.equal(await p.locator('#renaissanceRequired').innerText(),'40');assert.ok(await p.locator('#renaissanceBtn').isDisabled());
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Prestige old'}).locator('.save-controls button').first().click();await p.locator('#tabRenaissance').click();assert.equal(await p.locator('#renaissanceCurrent').innerText(),'×2');assert.equal(await p.locator('#renaissanceRequired').innerText(),'40');await p.locator('.masthead-controls [data-belimon-lang=fr]').click();await p.waitForFunction(()=>document.documentElement.lang==='fr');assert.match(await p.locator('#paneRenaissance').innerText(),/Gains actuels/);
  await p.locator('#tabTour').click();assert.ok(await p.locator('#homeCard').isVisible());await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'hidden',timeout:12000});
  if(await p.locator('#openChestBtn').isVisible())await p.locator('#openChestBtn').click();
  await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});slot=await read();assert.equal(slot.data.tower.event.reward.potion,2);assert.equal(slot.data.potions.petite,7);assert.equal(slot.data.food.large,0);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Renaissance multipliers are credited once in actual combat and survive reward reload',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:1440,height:950}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.01;});
  await boot(p,url+'/v2/','en');await create(p,'Starting prestige','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Prestige battle';fixture.data.renaissances=2;
  Object.assign(fixture.data.waifus[0],{level:100,xp:0,stats:{force:612,rapidite:204,constitution:408},maxHp:2448,hp:2448});fixture.data.tower.floor=10;fixture.data.tower.record=10;
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Prestige battle'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});
  await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'visible'});await p.locator('#eventAnnouncement').waitFor({state:'hidden'});await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await openCommands(p,'combat');await p.locator('[data-combat-action=heavy]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Prestige battle (import)');let slot=await read();assert.equal(slot.data.tower.event.reward.food.small,24);assert.equal(slot.data.food.small,24);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Prestige battle'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});slot=await read();assert.equal(slot.data.food.small,24);assert.equal(slot.data.renaissances,2);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Pages release refresh loads new portrait from a cached HTML page and preserves existing save',{timeout:90000},async()=>{
 const os=require('node:os');const {execFileSync}=require('node:child_process');const crypto=require('node:crypto');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'belimon-version-browser-'));
 const initial='a'.repeat(40),next='b'.repeat(40);
 function fixture(rev,change){
  const dir=path.join(tmp,rev);fs.mkdirSync(path.join(dir,'v2/assets'),{recursive:true});
  for(const name of ['js','css','assets'])fs.symlinkSync(path.join(root,name),path.join(dir,name),'dir');
  for(const name of ['js','css'])fs.symlinkSync(path.join(root,'v2',name),path.join(dir,'v2',name),'dir');
  fs.cpSync(path.join(root,'v2/assets/characters'),path.join(dir,'v2/assets/characters'),{recursive:true});
  if(change)fs.copyFileSync(path.join(dir,'v2/assets/characters/epeiste.png'),path.join(dir,'v2/assets/characters/griffeuse.png'));
  fs.copyFileSync(path.join(root,'v2/index.html'),path.join(dir,'v2/index.html'));
  execFileSync(process.execPath,[path.join(root,'.github/scripts/version-v2.cjs'),dir,rev]);
  return dir;
 }
 const oldDir=fixture(initial,false),newDir=fixture(next,true);let current=initial;
 const requests=[];
 const s=http.createServer((req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');requests.push(u.pathname+u.search);
   let file=u.pathname;if(file.endsWith('/'))file+='index.html';
   // Simulate a stale cached page until the release check requests the new URL.
   const dir=file==='/v2/index.html'&&u.searchParams.get('release')!==next?oldDir:current===initial?oldDir:newDir;
   const f=path.resolve(dir,'.'+file);
   res.setHeader('content-type',path.extname(f)==='.json'?'application/json':mime[path.extname(f)]||'application/octet-stream');
   res.setHeader('cache-control','public, max-age=600');
   res.end(fs.readFileSync(f));
  }catch(e){res.writeHead(404);res.end();}
 });
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port+'/v2/?edition=2&locale=fr';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url);await create(p,'Cache test','griffeuse');
  const oldPortrait=await p.locator('#activePortrait').getAttribute('src');assert.match(oldPortrait,/griffeuse\.png\?v=[a-f0-9]{16}$/);
  const oldSave=(await saves(p,db2))[0];
  current=next;
  // No forced reload during gameplay; a normal visit should adopt the new version.
  assert.equal(await p.locator('#playScreen').isVisible(),true);assert.equal(await p.locator('#activePortrait').getAttribute('src'),oldPortrait);
  await p.goto(url);await p.waitForURL(u=>u.searchParams.get('release')===next);
  await p.locator('#homeScreen').waitFor({state:'visible'});await openSaves(p);
  assert.deepEqual((await saves(p,db2))[0],oldSave);
  await p.locator('.save-card').filter({hasText:'Cache test'}).locator('.save-controls button').first().click();
  await p.locator('#playScreen').waitFor({state:'visible'});
  const portrait=await p.locator('#activePortrait').getAttribute('src');
  assert.notEqual(portrait,oldPortrait);
  const expected=crypto.createHash('sha256').update(fs.readFileSync(path.join(newDir,'v2/assets/characters/griffeuse.png'))).digest('hex').slice(0,16);
  assert.equal(portrait,'assets/characters/griffeuse.png?v='+expected);
  await p.waitForFunction(()=>document.querySelector('#activePortrait').naturalWidth===1086);
  assert.ok(requests.some(r=>r.includes('/v2/assets/characters/griffeuse.png?v='+expected)));
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));fs.rmSync(tmp,{recursive:true,force:true});}
});

test('two actual turn-report panels on mobile and PC, preserved after reload and translated',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.99;});
  await boot(p,url+'/v2/');await create(p,'Rapport source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  assert.equal(await p.locator('#turnReport').isVisible(),false);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Rapport réel';
  const h=fixture.data.waifus[0];
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...h,id:'enemy',classId:'mei',stats:{force:18,rapidite:6,constitution:12},hp:60,maxHp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Rapport réel'}).locator('.save-controls button').first().click();await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#turnReport').waitFor({state:'visible'});assert.match(await p.locator('#turnReport').innerText(),/En attente de ta première action/);
  const layout=()=>p.evaluate(()=>{const a=document.querySelector('#turnReport .player-report').getBoundingClientRect(),e=document.querySelector('#turnReport .enemy-report').getBoundingClientRect(),c=document.querySelector('#actionPanel').getBoundingClientRect();return {w:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,vertical:e.top>=a.bottom&&a.top>c.bottom&&Math.abs(e.left-a.left)<1&&Math.abs(e.width-a.width)<1};});
  const mobile=await layout();assert.ok(mobile.vertical);assert.equal(mobile.w,mobile.client);
  await openCommands(p,'combat');await p.locator('[data-combat-action=special]').click();
  let slot;
  for(let i=0;i<100;i++){slot=(await saves(p,db2)).find(x=>x.label==='Rapport réel (import)');if(slot.data.tower.combat?.turn===1)break;await new Promise(r=>setTimeout(r,200));}
  const report=slot.data.tower.combat.turnReport;assert.equal(report.turn,1);assert.equal(report.player.name,'Anaïs');assert.equal(report.enemy.name,'Mei');assert.equal(report.player.action,'Coup de couteau');
  assert.match(report.player.lines.join(' '),/Coup de couteau/);
  await p.locator('#turnReport [data-report-action=player]').waitFor({state:'visible'});
  assert.equal(await p.locator('#turnReport [data-report-action=player]').innerText(),report.player.action);
  assert.deepEqual(await p.locator('#turnReport [data-report-lines=player] li').allTextContents(),report.player.lines);
  assert.deepEqual(await p.locator('#turnReport [data-report-lines=enemy] li').allTextContents(),report.enemy.lines);
  await p.setViewportSize({width:1280,height:950});
  const right=p.locator('#desktopTurnReports .turn-report').first();
  await right.waitFor({state:'visible'});assert.equal(await p.locator('#turnReport').isVisible(),false);
  const pc=await p.evaluate(()=>{const a=document.querySelector('#desktopTurnReports .player-report').getBoundingClientRect(),e=document.querySelector('#desktopTurnReports .enemy-report').getBoundingClientRect(),c=document.querySelector('#actionPanel').getBoundingClientRect();return {w:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,vertical:e.top>=a.bottom&&a.left>=c.right&&Math.abs(e.left-a.left)<1};});assert.ok(pc.vertical);assert.equal(pc.w,pc.client);
  assert.equal(await right.locator('[data-report-turn]').innerText(),'Tour 1');
  // A normal reload must restore the exact report before the next action.
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
  await p.locator('.save-card').filter({hasText:'Rapport réel'}).locator('.save-controls button').first().click();await right.waitFor({state:'visible'});
  assert.deepEqual(await right.locator('[data-report-lines=player] li').allTextContents(),report.player.lines);
  assert.deepEqual(await right.locator('[data-report-lines=enemy] li').allTextContents(),report.enemy.lines);
  await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');
  assert.match(await right.locator('.player-report h4').innerText(),/Your actions/i);
  assert.match(await right.locator('.enemy-report h4').innerText(),/Opponent's actions/i);
  assert.equal(await right.locator('[data-report-action=player]').innerText(),'Knife Strike');
  await openCommands(p,'combat');await p.locator('[data-combat-action=defend]').click();
  for(let i=0;i<100;i++){slot=(await saves(p,db2)).find(x=>x.label==='Rapport réel (import)');if(slot.data.tower.combat?.turn===2)break;await new Promise(r=>setTimeout(r,200));}
  assert.equal(slot.data.tower.combat.turn,2);assert.equal(slot.data.tower.combat.previousTurnReports[0].turn,1);
  await p.waitForFunction(()=>document.querySelectorAll('#desktopTurnReports .turn-report').length===2);
  assert.deepEqual(await p.locator('#desktopTurnReports [data-report-turn]').allTextContents(),['Turn 2','Turn 1']);
  await p.setViewportSize({width:390,height:844});assert.equal(await p.locator('#desktopTurnReports').isVisible(),false);assert.equal(await p.locator('#turnReport [data-report-turn]').innerText(),'Turn 2');
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('defeat modal keeps the last two action reports even after the tower resets',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.2;});
  await boot(p,url+'/v2/');await create(p,'Défaite source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Défaite rapport';
  const h=fixture.data.waifus[0];h.hp=1;fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...h,id:'enemy',classId:'epeiste',hp:72,maxHp:72,stats:{force:18,rapidite:6,constitution:12},towerStatBonus:0}};
  fixture.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[h.id],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Défaite rapport'}).locator('.save-controls button').first().click();
  await p.locator('#combatActionsGrid').waitFor({state:'visible'});await openCommands(p,'combat');await p.locator('[data-combat-action=defend]').click();
  await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});assert.match(await p.locator('#eventResultTitle').innerText(),/DÉFAITE/);
  const final=p.locator('#resultTurnReport');assert.ok(await final.isVisible());assert.match(await final.locator('[data-report-lines=player]').innerText(),/KO/);assert.match(await final.locator('[data-report-lines=enemy]').innerText(),/dégâts/);
  assert.equal(await p.locator('#turnReport').isVisible(),false);
  assert.ok(await p.locator('#homeCard').isVisible());assert.equal(await p.locator('#playerCombatCard').isVisible(),false);assert.equal(await p.locator('#enemyCombatCard').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('early XP curve: old excess XP stays intact in combat and can claim levels without consuming food after a safe return',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'XP source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const old=structuredClone((await saves(p,db2))[0]);old.label='Legacy XP idle';old.data.food={small:0,large:0};
  const h=old.data.waifus[0];Object.assign(h,{xp:95,hp:33,energy:70});
  const fighting=structuredClone(old);fighting.label='Legacy XP fight';
  fighting.data.tower.room='event';fighting.data.tower.event={type:'combat',state:'fighting',enemy:{id:'xp-enemy',classId:'epeiste',level:1,stats:{force:18,rapidite:6,constitution:12},maxHp:72,hp:72,energy:100,towerStatBonus:0}};
  fighting.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[h.id],knockedOutIds:[],effects:{player:{},enemy:{}}};
  const ko=structuredClone(old);ko.label='Legacy XP KO';ko.data.waifus[0].hp=0;
  await seed(p,old);await seed(p,fighting);await seed(p,ko);
  const read=async(label)=>(await saves(p,db2)).find(x=>x.label===label+' (import)');
  const check=(slot,level,xp,hp,maxHp,energy)=>{const a=slot.data.waifus[0];assert.equal(a.level,level);assert.equal(a.xp,xp);assert.equal(a.hp,hp);assert.equal(a.maxHp,maxHp);assert.equal(a.energy,energy);assert.deepEqual(slot.data.food,{small:0,large:0});};
  // Legacy fighting saves are not invalidated and no level/stats change happens on loading.
  await p.locator('.save-card').filter({hasText:'Legacy XP fight'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#tabWaifus').click();await p.locator('.owned-card').first().click();assert.equal(await p.locator('#detailEvolutionText').innerText(),'95 / 20');
  assert.equal(await p.locator('#feedConfirm').isDisabled(),true);
  assert.match(await p.locator('#feedPreview').innerText(),/battle/i);
  await p.evaluate(()=>document.querySelector('#feedConfirm').click());check(await read('Legacy XP fight'),1,95,33,66,70);
  await p.locator('#detailClose').click();await p.locator('#menuBtn').click();await openSaves(p);
  // Outside combat, zero food is not an obstacle to redeeming already earned XP.
  await p.locator('.save-card').filter({hasText:'Legacy XP idle'}).locator('.save-controls button').first().click();
  check(await read('Legacy XP idle'),1,95,33,66,70);
  await p.locator('#tabWaifus').click();await p.locator('.owned-card').first().click();
  assert.equal(await p.locator('#detailEvolutionText').innerText(),'95 / 20');assert.equal(await p.locator('#feedConfirm').isEnabled(),true);
  assert.match(await p.locator('#feedConfirm').innerText(),/Level up/i);
  assert.equal(await p.locator('#feedQuantityControls').isVisible(),false);
  await p.locator('#feedConfirm').click();await p.waitForFunction(()=>document.querySelector('#detailEvolutionText')?.textContent==='75 / 50');
  check(await read('Legacy XP idle'),2,75,88,88,70);
  await p.locator('#feedConfirm').click();await p.waitForFunction(()=>document.querySelector('#detailEvolutionText')?.textContent==='25 / 85');
  check(await read('Legacy XP idle'),3,25,110,110,70);
  assert.equal(await p.locator('#feedConfirm').isDisabled(),true);
  await p.locator('#detailClose').click();await p.locator('#openGuideBtn').click();assert.match(await p.locator('.guide-intro').innerText(),/20 XP.*2,000 XP/i);
  await p.locator('#guideBackBtn').click();await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
  check(await read('Legacy XP idle'),3,25,110,110,70);
  check(await read('Legacy XP fight'),1,95,33,66,70);
  await p.locator('.save-card').filter({hasText:'Legacy XP KO'}).locator('.save-controls button').first().click();await p.locator('#tabWaifus').click();await p.locator('.owned-card').first().click();
  await p.locator('#feedConfirm').click();await p.waitForFunction(()=>document.querySelector('#detailEvolutionText')?.textContent==='75 / 50');
  check(await read('Legacy XP KO'),2,75,0,88,70);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('individual and multiple waifu sales show exact fixed prices, require confirmation and save atomically',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Vente source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Vente test';fixture.data.food={small:12,large:4};fixture.data.bonuses={force:3,rapidite:1,constitution:2};fixture.data.renaissances=5;
  const hero=fixture.data.waifus[0];hero.id='a';hero.nickname='Anaïs';fixture.data.activeWaifuId='a';
  const characters=await p.evaluate(()=>[['b','epeiste',10],['c','occultiste',20],['d','bagarreuse',5]].map(([id,classId,level])=>{
    const {stats,maxHp}=window.BellymonEvolution.characterStats(classId,level);
    return {id,classId,level,xp:0,stats,maxHp,hp:maxHp,energy:100,injuredUntil:0};
  }));
  characters.find(h=>h.id==='d').xp=184;fixture.data.waifus.push(...characters);
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Vente test'}).locator('.save-controls button').first().click();await p.locator('#tabWaifus').click();
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Vente test (import)');
  const card=id=>p.locator(`#ownedGrid [data-hero-id="${id}"]`);
  await card('d').click();await p.locator('#waifuDetailOverlay').waitFor({state:'visible'});
  assert.match(await p.locator('#detailSell').innerText(),/25 steaks/);
  await p.locator('#feedConfirm').click();await p.waitForFunction(()=>document.querySelector('#detailMeta')?.textContent.includes('Niveau 6'));
  assert.match(await p.locator('#detailSell').innerText(),/30 steaks/);assert.equal(await p.locator('#detailSell').isEnabled(),true);
  await p.locator('#detailSell').click();assert.match(await p.locator('#confirmMessage').innerText(),/30 steaks/);
  await p.locator('#confirmCancel').click();assert.equal((await read()).data.food.small,11);assert.equal((await read()).data.waifus.length,4);
  await p.locator('#detailSell').click();await p.locator('#confirmAccept').click();await p.locator('#waifuDetailOverlay').waitFor({state:'hidden'});
  let slot=await read();assert.equal(slot.data.food.small,41);assert.equal(slot.data.waifus.length,3);assert.equal(await card('d').count(),0);
  await p.locator('#saleModeBtn').click();assert.equal(await p.locator('#saleModeBtn').getAttribute('aria-pressed'),'true');
  await card('a').click();await card('b').click();assert.match(await p.locator('#saleBatchBtn').innerText(),/55 steaks/);assert.equal(await card('a').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#waifuDetailOverlay').isVisible(),false);
  await card('c').click();assert.equal(await p.locator('#saleBatchBtn').isDisabled(),true);assert.match(await p.locator('#saleSelectionHint').innerText(),/conserver au moins une/);
  await card('c').click();assert.equal(await p.locator('#saleBatchBtn').isEnabled(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.setViewportSize({width:1280,height:950});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),1280);
  await p.locator('#saleBatchBtn').click();assert.match(await p.locator('#confirmMessage').innerText(),/2 waifus.*55 steaks/);
  await p.locator('#confirmCancel').click();assert.equal((await read()).data.waifus.length,3);
  assert.equal(await card('a').getAttribute('aria-pressed'),'true');
  await p.locator('#saleBatchBtn').click();await p.locator('#confirmAccept').click();
  await p.waitForFunction(()=>document.querySelectorAll('#ownedGrid [data-hero-id]').length===1);
  slot=await read();assert.equal(slot.data.food.small,96);assert.equal(slot.data.food.large,4);assert.deepEqual(slot.data.waifus.map(x=>x.id),['c']);assert.equal(slot.data.activeWaifuId,'c');assert.equal(slot.data.renaissances,5);assert.deepEqual(slot.data.bonuses,fixture.data.bonuses);
  assert.equal(await p.locator('#saleModeBtn').isDisabled(),true);await card('c').click();assert.equal(await p.locator('#detailSell').isDisabled(),true);await p.locator('#detailClose').click();
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Vente test'}).locator('.save-controls button').first().click();
  assert.equal((await read()).data.food.small,96);assert.deepEqual((await read()).data.waifus.map(x=>x.id),['c']);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('both sale entry points are blocked during battle and English labels show the exact price',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Sale fight source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Sale fight';
  const h=fixture.data.waifus[0];fixture.data.waifus.push({...h,id:'b'});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...h,id:'enemy',towerStatBonus:0}};
  fixture.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[h.id],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Sale fight'}).locator('.save-controls button').first().click();
  await p.locator('#tabWaifus').click();assert.equal(await p.locator('#saleModeBtn').isDisabled(),true);
  await p.locator('#ownedGrid [data-hero-id=b]').click();assert.equal(await p.locator('#detailSell').isDisabled(),true);assert.match(await p.locator('#detailSell').innerText(),/Sell · 5 steaks/);
  assert.equal(await p.locator('#detailSell').getAttribute('title'),'Sales are unavailable during battle.');
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Paloma and Quintina show live passive skill damage bonus, actual used bonus and relay changes',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.3;});
  await boot(p,url+'/v2/');await create(p,'Bonus source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Bonus passifs';
  const character=(id,classId,hp,stats,maxHp)=>({id,classId,level:1,xp:0,hp,maxHp,stats,energy:100,injuredUntil:0});
  fixture.data.waifus=[character('p','paloma',72,{force:12,rapidite:6,constitution:18},96),character('q','quintina',33,{force:12,rapidite:18,constitution:6},66)];
  fixture.data.activeWaifuId='p';fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...character('e','bagarreuse',96,{force:12,rapidite:6,constitution:18},96),towerStatBonus:0}};
  fixture.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:['p'],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Bonus passifs'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const badge=p.locator('#playerEffectsLine .is-passive-power');
  assert.match(await badge.innerText(),/Faim de loup : \+25 %/);
  await p.locator('#statusDetailsBtn').click();assert.match(await p.locator('#effectsContent').innerText(),/Force ×1,625/);assert.match(await p.locator('#effectsContent').innerText(),/toutes les attaques/);await p.locator('#effectsClose').click();
  await openCommands(p,'combat');assert.match(await p.locator('[data-combat-action=special]').innerText(),/Faim de loup/);await p.locator('[data-combat-action=special]').click();
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Bonus passifs (import)');
  async function waitTurn(n){for(let i=0;i<100;i++){const slot=await read();if(slot?.data.tower.combat?.turn===n)return slot;await new Promise(r=>setTimeout(r,200));}assert.fail('Timeout turn '+n);}
  let slot=await waitTurn(1);const hero=slot.data.waifus[0];
  const pct=(factor)=>String(Math.round(factor*1000)/10).replace('.',',');
  assert.ok(hero.hp<72);
  await p.waitForFunction(text=>document.querySelector('#playerEffectsLine .is-passive-power')?.textContent.includes(text),'+'+pct(1-hero.hp/96)+' %');
  assert.match(await p.locator('#turnReport [data-report-lines=player]').innerText(),/Bonus de PV manquants au lancement : \+25 %/);
  await openCommands(p,'misc');await p.locator('#switchFighterBtn').click();await p.locator('[data-fighter-hero-id=q]').click();
  for(let i=0;i<100;i++){slot=await read();if(slot.data.activeWaifuId==='q')break;await new Promise(r=>setTimeout(r,100));}
  assert.equal(slot.data.activeWaifuId,'q');assert.equal(slot.data.tower.combat.turn,1);
  const q=slot.data.waifus[1];assert.equal(q.hp,33);
  await p.waitForFunction(text=>document.querySelector('#playerEffectsLine .is-passive-power')?.textContent.includes(text),'Plat brûlant : +'+pct(Math.min(2*(1-q.hp/66),1))+' %');
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Bonus passifs'}).locator('.save-controls button').first().click();
  assert.match(await badge.innerText(),/Plat brûlant/);await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');
  assert.match(await badge.innerText(),/Scalding Plate/);await openCommands(p,'combat');assert.match(await p.locator('[data-combat-action=special]').innerText(),/Scalding Plate/);await p.locator('[data-combat-action=light]').click();slot=await waitTurn(2);assert.match(slot.data.tower.combat.turnReport.player.lines.join(' '),/Bonus de PV manquants au lancement : \+100 % \(Force ×2\)/);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('potion resale uses only steaks, displays stock and batch price, cancels and persists',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Potions source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Potions test';fixture.data.food={small:12,large:4};fixture.data.potions={petite:5,grande:3,supreme:0};fixture.data.renaissances=8;
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Potions test'}).locator('.save-controls button').first().click();await p.locator('#tabBoutique').click();
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Potions test (import)');
  assert.equal(await p.locator('#shopBuyTab').getAttribute('aria-selected'),'true');
  assert.equal(await p.locator('#shopBuyPane').isVisible(),true);assert.equal(await p.locator('#shopSellPane').isVisible(),false);
  assert.equal(await p.locator('[data-shop-buy=petite][data-food-type=small]').isVisible(),true);
  assert.equal(await p.locator('[data-shop-sell=petite]').isVisible(),false);
  await p.locator('#shopSellTab').click();assert.equal(await p.locator('#shopSellTab').getAttribute('aria-selected'),'true');
  assert.equal(await p.locator('#shopBuyPane').isVisible(),false);assert.equal(await p.locator('#shopSellPane').isVisible(),true);
  assert.equal(await p.locator('[data-shop-buy=petite][data-food-type=small]').isVisible(),false);
  const btn=p.locator('[data-shop-sell=petite]'),qty=p.locator('[data-shop-quantity=petite]');
  assert.match(await btn.innerText(),/7 steaks/);
  assert.equal(await p.locator('[data-shop-sell=supreme]').isDisabled(),true);
  await qty.fill('3');assert.match(await btn.innerText(),/21 steaks/);
  await qty.fill('6');assert.equal(await btn.isDisabled(),true);
  await qty.fill('3');await btn.click();assert.match(await p.locator('#confirmMessage').innerText(),/21 steaks/);
  await p.locator('#confirmCancel').click();assert.equal((await read()).data.potions.petite,5);
  await btn.click();await p.locator('#confirmAccept').click();await p.waitForFunction(()=>document.querySelector('[data-shop-stock=petite]')?.textContent.includes('2'));
  let slot=await read();assert.deepEqual(slot.data.food,{small:33,large:4});assert.equal(slot.data.potions.petite,2);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.setViewportSize({width:1280,height:900});await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');
  assert.match(await p.locator('[data-shop-sell=grande]').innerText(),/Sell.*12 steaks/);
  assert.match(await p.locator('#shopSellTab').innerText(),/Sell/);
  await p.locator('#shopSellTab').press('ArrowLeft');assert.equal(await p.locator('#shopBuyTab').getAttribute('aria-selected'),'true');
  await p.locator('[data-shop-buy=petite][data-food-type=large]').click();
  await p.waitForFunction(()=>document.querySelector('[data-shop-buy-stock=petite]')?.textContent.includes('3'));
  assert.equal(await p.locator('#shopBuyPane').isVisible(),true);
  assert.deepEqual((await read()).data.food,{small:33,large:1});assert.equal((await read()).data.potions.petite,3);
  await p.locator('#shopSellTab').click();assert.match(await p.locator('[data-shop-stock=petite]').innerText(),/3/);
  await p.locator('#tabWaifus').click();await p.locator('#tabBoutique').click();
  assert.equal(await p.locator('#shopBuyTab').getAttribute('aria-selected'),'true');
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Potions test'}).locator('.save-controls button').first().click();
  assert.deepEqual((await read()).data.food,{small:33,large:1});assert.equal((await read()).data.potions.petite,3);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Série 4: validated portraits, Sabrina passive, Tamara poison across turns and save, victory after failed capture',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
  await boot(p,url+'/v2/','en');await create(p,'Series 4 source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Série 4 poison';
  const character=(id,classId,hp,stats,maxHp)=>({id,classId,level:1,xp:0,hp,maxHp,stats,energy:100,injuredUntil:0});
  fixture.data.waifus=[character('t','tamara',60,{force:18,rapidite:6,constitution:12},60),character('s','sabrina',72,{force:12,rapidite:6,constitution:18},96)];
  fixture.data.activeWaifuId='t';fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'fighting',enemy:{...character('e','sabrina',96,{force:12,rapidite:6,constitution:18},96),towerStatBonus:0}};
  fixture.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:['t'],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Série 4 poison'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.evaluate(()=>{Math.random=()=>.99});
  assert.match(await p.locator('#activePortrait').getAttribute('src'),/tamara\.png/);
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Scalding Plate/);
  await openCommands(p,'combat');assert.match(await p.locator('#specialActionName').innerText(),/Meteor Burger/);
  await p.locator('[data-combat-action=special]').click();
  const read=async()=> (await saves(p,db2)).find(x=>x.label==='Série 4 poison (import)');
  async function waitTurn(n){for(let i=0;i<100;i++){const slot=await read();if(slot?.data.tower.combat?.turn===n)return slot;await new Promise(r=>setTimeout(r,200));}assert.fail('Timeout turn '+n);}
  let slot=await waitTurn(1);const hp=slot.data.tower.event.enemy.hp;
  assert.deepEqual(slot.data.tower.combat.effects.enemy.poison,{startTurn:2,expiresTurn:4});
  await p.waitForFunction(()=>document.querySelector('#enemyEffectsLine')?.textContent.includes('Food Poisoning'));
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Food Poisoning.*3 turns/);
  await openCommands(p,'misc');await p.locator('#switchFighterBtn').click();await p.locator('[data-fighter-hero-id=s]').click();
  for(let i=0;i<100;i++){slot=await read();if(slot.data.activeWaifuId==='s')break;await new Promise(r=>setTimeout(r,100));}
  assert.equal(slot.data.activeWaifuId,'s');assert.equal(slot.data.tower.combat.turn,1);assert.equal(slot.data.tower.event.enemy.hp,hp);
  await openCommands(p,'combat');await p.locator('[data-combat-action=defend]').click();slot=await waitTurn(2);
  assert.equal(slot.data.tower.event.enemy.hp,hp-5);
  await p.waitForFunction(()=>document.querySelector('#playerEffectsLine')?.textContent.includes('Scalding Plate'));
  assert.match(await p.locator('#activePortrait').getAttribute('src'),/sabrina\.png/);
  assert.match(await p.locator('#turnReport [data-report-lines=enemy]').innerText(),/Food Poisoning.*5 HP/);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
  const persisted=await read();assert.equal(persisted.data.tower.combat.effects.enemy.poison.expiresTurn,4);
  const lethal=structuredClone(fixture);lethal.label='Poison capture';lethal.data.tower.event.enemy.hp=5;
  lethal.data.tower.combat={turn:1,lastMessage:'Poison',usedHeroIds:['t'],knockedOutIds:[],effects:{player:{},enemy:{poison:{startTurn:2,expiresTurn:4}}}};
  await seed(p,lethal);await p.locator('.save-card').filter({hasText:'Poison capture'}).locator('.save-controls button').first().click();
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'misc');await p.locator('[data-combat-action=capture]').click();
  await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
  const won=(await saves(p,db2)).find(x=>x.label==='Poison capture (import)');
  assert.equal(won.data.tower.event.state,'won');assert.equal(won.data.tower.event.enemy.hp,0);assert.equal(won.data.food.small,2);assert.equal(won.data.waifus.length,2);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Maison: replaces both cards only at floor-one rest; navigation and commands unchanged; mobile, desktop, return, reload and higher floors',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Maison test','epeiste');
  const home=p.locator('#homeCard'),player=p.locator('#playerCombatCard'),enemy=p.locator('#enemyCombatCard');
  async function checkHome(){
   await home.waitFor({state:'visible'});assert.equal(await home.innerText(),'🏠\nMaison');
   assert.equal(await player.isVisible(),false);assert.equal(await enemy.isVisible(),false);
   assert.ok(await p.locator('#advanceBtn').isVisible());assert.ok(await p.locator('#shortcutActions').isVisible());assert.ok(await p.locator('#towerAutoButton').isVisible());
   assert.equal(await p.locator('#combatActionsGrid').isVisible(),false);
   assert.ok(await home.evaluate(e=>{let b=e.getBoundingClientRect(),a=e.parentElement.getBoundingClientRect();return Math.abs(a.width-b.width)<2&&b.height>=200&&e.scrollWidth<=e.clientWidth;}));
  }
  await checkHome();await p.locator('#toast').waitFor({state:'hidden'});await p.locator('.arena-tabs').evaluate(e=>e.scrollIntoView({block:'start'}));if(process.env.MAISON_SCREENSHOTS)await p.screenshot({path:'/tmp/maison-pc.png'});await p.setViewportSize({width:390,height:844});await checkHome();await p.locator('.arena-tabs').evaluate(e=>e.scrollIntoView({block:'start'}));if(process.env.MAISON_SCREENSHOTS)await p.screenshot({path:'/tmp/maison-mobile.png'});
  await p.locator('#tabWaifus').click();assert.ok(await p.locator('.owned-card').first().isVisible());await p.locator('#tabTour').click();await checkHome();
  await p.evaluate(()=>{Math.random=()=>.2;});await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'hidden'});await player.waitFor({state:'visible'});
  assert.ok(await enemy.isVisible());assert.equal(await home.isVisible(),false);assert.ok(await p.locator('#startCombatBtn').isVisible());
  assert.ok(await p.locator('#activePortrait').evaluate(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width/r.height-.75)<.02;}));
  await p.locator('#quitTowerBtn').click();await p.locator('#confirmAccept').click();await checkHome();
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Maison test'}).locator('.save-controls button').first().click();await checkHome();
  await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');assert.equal(await home.innerText(),'🏠\nHome');
  await p.locator('#menuBtn').click();await openSaves(p);const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Higher floor';fixture.data.tower.floor=2;fixture.data.tower.record=2;
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Higher floor'}).locator('.save-controls button').first().click();
  assert.ok(await player.isVisible());assert.ok(await enemy.isVisible());assert.equal(await home.isVisible(),false);assert.equal(await p.locator('#shortcutActions').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Tamara idle: plays only on visible large portraits, preserves poster, pauses on tabs, reduced motion and unavailable media',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Idle source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Tamara idle';
  Object.assign(fixture.data.waifus[0],{classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'sabrina',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Tamara idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait');await active.scrollIntoViewIfNeeded();
  const video=p.locator('#activePortraitIdle'),enemy=p.locator('#eventEnemyPortraitIdle');
  await video.waitFor({state:'visible',timeout:10000});await enemy.waitFor({state:'visible',timeout:10000});
  assert.match(await video.getAttribute('src'),/tamara-idle\.mp4/);assert.match(await enemy.getAttribute('src'),/sabrina-idle\.mp4/);assert.match(await active.getAttribute('src'),/tamara\.png/);
  assert.ok(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline&&!v.paused&&!v.controls));
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  assert.ok(await video.evaluate(v=>{const a=v.getBoundingClientRect(),b=v.previousElementSibling.getBoundingClientRect();return Math.abs(a.width-b.width)<2&&Math.abs(a.height-b.height)<2;}));
  await p.locator('#tabWaifus').click();await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);
  assert.equal(await p.locator('#ownedGrid video').count(),0);
  await p.locator('.owned-card').first().click();const detail=p.locator('#detailPortraitIdle');await detail.waitFor({state:'visible',timeout:10000});await p.locator('#detailView').click();
  const large=p.locator('#largePortraitIdle');await large.waitFor({state:'visible',timeout:10000});assert.equal(await detail.evaluate(v=>v.paused),true);
  await p.locator('#portraitClose').click();await detail.waitFor({state:'visible',timeout:10000});
  await p.emulateMedia({reducedMotion:'reduce'});await detail.waitFor({state:'hidden'});assert.equal(await detail.evaluate(v=>v.paused),true);assert.ok(await p.locator('#detailPortrait').isVisible());
  await p.emulateMedia({reducedMotion:'no-preference'});await detail.waitFor({state:'visible',timeout:10000});
  await p.locator('#detailClose').click();await p.locator('#tabTour').click();await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  // A native media error must leave the original illustration visible.
  await video.evaluate(v=>v.dispatchEvent(new Event('error')));await video.waitFor({state:'hidden'});assert.ok(await active.isVisible());assert.equal(await video.evaluate(v=>v.paused),true);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Rina approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Rina source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Rina idle';
  Object.assign(fixture.data.waifus[0],{classId:'rina',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Rina idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/rina-idle\.mp4/);assert.match(await active.getAttribute('src'),/rina\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Quintina approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Quintina source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Quintina idle';
  Object.assign(fixture.data.waifus[0],{classId:'quintina',stats:{force:12,rapidite:18,constitution:6},maxHp:66,hp:66});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Quintina idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/quintina-idle\.mp4/);assert.match(await active.getAttribute('src'),/quintina\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Paloma approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Paloma source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Paloma idle';
  Object.assign(fixture.data.waifus[0],{classId:'paloma',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Paloma idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/paloma-idle\.mp4/);assert.match(await active.getAttribute('src'),/paloma\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Olivia approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Olivia source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Olivia idle';
  Object.assign(fixture.data.waifus[0],{classId:'olivia',stats:{force:18,rapidite:6,constitution:12},maxHp:72,hp:72});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Olivia idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/olivia-idle\.mp4/);assert.match(await active.getAttribute('src'),/olivia\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Na-eun approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Na-eun source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Na-eun idle';
  Object.assign(fixture.data.waifus[0],{classId:'na_eun',stats:{force:12,rapidite:12,constitution:12},maxHp:78,hp:78});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Na-eun idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/na_eun-idle\.mp4/);assert.match(await active.getAttribute('src'),/na_eun\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Mei approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Mei source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Mei idle';
  Object.assign(fixture.data.waifus[0],{classId:'mei',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Mei idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/mei-idle\.mp4/);assert.match(await active.getAttribute('src'),/mei\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Lydie approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Lydie source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Lydie idle';
  Object.assign(fixture.data.waifus[0],{classId:'envouteuse',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Lydie idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/envouteuse-idle\.mp4/);assert.match(await active.getAttribute('src'),/envouteuse\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Keïla approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Keïla source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Keïla idle';
  Object.assign(fixture.data.waifus[0],{classId:'spectre',stats:{force:12,rapidite:18,constitution:6},maxHp:66,hp:66});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Keïla idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/spectre-idle\.mp4/);assert.match(await active.getAttribute('src'),/spectre\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Johanna approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Johanna source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Johanna idle';
  Object.assign(fixture.data.waifus[0],{classId:'maudite',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Johanna idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/maudite-idle\.mp4/);assert.match(await active.getAttribute('src'),/maudite\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Iris approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Iris source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Iris idle';
  Object.assign(fixture.data.waifus[0],{classId:'nemesis',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Iris idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/nemesis-idle\.mp4/);assert.match(await active.getAttribute('src'),/nemesis\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Héloïse approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Héloïse source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Héloïse idle';
  Object.assign(fixture.data.waifus[0],{classId:'vampire',stats:{force:18,rapidite:6,constitution:12},maxHp:72,hp:72});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Héloïse idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/vampire-idle\.mp4/);assert.match(await active.getAttribute('src'),/vampire\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Gwenaëlle approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Gwenaëlle source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Gwenaëlle idle';
  Object.assign(fixture.data.waifus[0],{classId:'exorciste',stats:{force:12,rapidite:12,constitution:12},maxHp:78,hp:78});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Gwenaëlle idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/exorciste-idle\.mp4/);assert.match(await active.getAttribute('src'),/exorciste\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Fanny approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Fanny source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Fanny idle';
  Object.assign(fixture.data.waifus[0],{classId:'archere_arcanique',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Fanny idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/archere_arcanique-idle\.mp4/);assert.match(await active.getAttribute('src'),/archere_arcanique\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Émeline approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Émeline source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Émeline idle';
  Object.assign(fixture.data.waifus[0],{classId:'pretresse',stats:{force:12,rapidite:12,constitution:12},maxHp:78,hp:78});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Émeline idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/pretresse-idle\.mp4/);assert.match(await active.getAttribute('src'),/pretresse\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Daniela approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Daniela source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Daniela idle';
  Object.assign(fixture.data.waifus[0],{classId:'bagarreuse',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Daniela idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/bagarreuse-idle\.mp4/);assert.match(await active.getAttribute('src'),/bagarreuse\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Célia approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Célia source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Célia idle';
  Object.assign(fixture.data.waifus[0],{classId:'occultiste',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Célia idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/occultiste-idle\.mp4/);assert.match(await active.getAttribute('src'),/occultiste\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Bethy approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Bethy source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Bethy idle';
  Object.assign(fixture.data.waifus[0],{classId:'epeiste',stats:{force:18,rapidite:6,constitution:12},maxHp:72,hp:72});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Bethy idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/epeiste-idle\.mp4/);assert.match(await active.getAttribute('src'),/epeiste\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Anaïs approved idle is playable on PC and phone and preserves its still portrait',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:960,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Anaïs source','griffeuse');await p.locator('#menuBtn').click();await openSaves(p);
  const fixture=structuredClone((await saves(p,db2))[0]);fixture.label='Anaïs idle';
  Object.assign(fixture.data.waifus[0],{classId:'griffeuse',stats:{force:12,rapidite:18,constitution:6},maxHp:66,hp:66});
  fixture.data.tower.room='event';fixture.data.tower.event={type:'combat',state:'pending',enemy:{...fixture.data.waifus[0],id:'opponent',classId:'tamara',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,towerStatBonus:0}};
  await seed(p,fixture);await p.locator('.save-card').filter({hasText:'Anaïs idle'}).locator('.save-controls button').first().click();
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/griffeuse-idle\.mp4/);assert.match(await active.getAttribute('src'),/griffeuse\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();await video.waitFor({state:'visible',timeout:10000});
  assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.emulateMedia({reducedMotion:'reduce'});await video.waitFor({state:'hidden'});assert.equal(await video.evaluate(v=>v.paused),true);assert.ok(await active.isVisible());
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('chest loot: mobile and PC, exact exclusive reels, old inventory and reward, saved once, FR/EN, unchanged trap',{timeout:180000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const mobile of [true,false]){
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   const lang=mobile?'fr':'en';
   await boot(p,url+'/v2/',lang);await create(p,'Chest source','griffeuse');await p.locator('#openGuideBtn').click();assert.match(await p.locator('#guideScreen').innerText(),mobile?/Coffre non piégé : 60 %/:/Non-trapped chest: 60%/);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
   const base=(await saves(p,db2))[0];
   const cases=[
    {label:'Potion loot',draws:[.6,.5,.9,.1,.4],reward:{food:{small:0,large:0},bonus:'rapidite',potion:2},quantity:'🧪 ×2',caption:mobile?'Petite potion':'Minor potion',bonus:true},
    {label:'Gigot loot',draws:[.6,.49,.9,.25],reward:{food:{small:0,large:6},bonus:null},quantity:'🍖 ×6',caption:mobile?'Gigot':'Meat leg'},
    {label:'Steak loot',draws:[.59999,.99,.25],reward:{food:{small:12,large:0},bonus:null},quantity:'🥩 ×12',caption:'Steak'},
    {label:'Legacy loot',reward:{food:{small:4,large:0},bonus:null},quantity:'🥩 ×4',caption:'Steak',legacy:true},
    {label:'Trap chest',trap:true,draws:[.1]}
   ];
   for(const c of mobile?cases:cases.slice(0,2)){
    const fixture=structuredClone(base);fixture.label=c.label;fixture.data.renaissances=2;delete fixture.data.potions;
    fixture.data.tower.room='event';fixture.data.tower.event=c.legacy?{type:'chest',state:'opened',reward:c.reward,rewardAcknowledged:false}:{type:c.trap?'trap':'chest',state:'pending'};
    if(c.legacy)fixture.data.food.small=4; // already credited in the old save
    await seed(p,fixture);
    if(c.reward?.potion){
     // Simulate an actual old on-disk save, rather than the import path
     // which already initializes an empty potion inventory.
     const old=(await saves(p,db2)).find(x=>x.label===c.label+' (import)');delete old.data.potions;
     await p.evaluate(({old,db2})=>new Promise((resolve,reject)=>{
      localStorage.setItem('belimon_v2_slot_'+old.id,JSON.stringify(old));
      const q=indexedDB.open(db2,1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result;const tx=d.transaction('slots','readwrite');tx.objectStore('slots').put(old);tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error);};
     }),{old,db2});
     await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
     assert.equal((await saves(p,db2)).find(x=>x.label===c.label+' (import)').data.potions,undefined);
    }
    await p.evaluate(draws=>{let i=0;const real=Math.random;Math.random=()=>new Error().stack.includes('chestReward')||new Error().stack.includes('select (')?(draws[i++]??.99):real();},c.draws||[]);
    await p.locator('.save-card').filter({hasText:c.label}).locator('.save-controls button').first().click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
    const read=async()=> (await saves(p,db2)).find(x=>x.label===c.label+' (import)');
    const initial=await read();assert.equal(initial.data.tower.event.state,'opened');
    if(c.trap){
     assert.ok(initial.data.tower.event.trapType);assert.equal(initial.data.tower.event.reward,undefined);assert.deepEqual(initial.data.food,base.data.food);assert.deepEqual(initial.data.potions,{petite:0,grande:0,supreme:0});
    }else{
     assert.deepEqual(initial.data.tower.event.reward,c.reward);
     if(c.reward.potion){assert.deepEqual(initial.data.potions,{petite:2,grande:0,supreme:0});assert.equal(initial.data.bonuses.rapidite,base.data.bonuses.rapidite+1);}
     else assert.deepEqual(initial.data.potions,{petite:0,grande:0,supreme:0});
     assert.deepEqual(initial.data.food,c.reward.food);
     if(mobile||!c.reward.potion)await p.locator('#v16RevealSkip').evaluate(el=>{if(!el.hidden)el.click()});
     await p.locator('#eventResultClose').waitFor({state:'visible'});
     await p.waitForFunction(()=>!document.querySelector('#eventResultClose').disabled);
     const reel=p.locator('#v16Showcase .v16-reel-col');assert.equal(await reel.count(),c.bonus?2:1);
     assert.equal(await reel.first().locator('.v16-reel-value').last().innerText(),c.quantity);
     assert.equal(await p.locator('#v16Showcase .v16-slot-caption').innerText(),c.caption);
     assert.equal(await p.locator('#resultLootItems').isVisible(),false);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     if(c.reward.potion){assert.match(initial.data.tower.history[0],/🧪 Petite potion ×2/);assert.match(await p.locator('#logTop').textContent(),mobile?/🧪 Petite potion ×2/:/🧪 Minor potion ×2/);assert.match(await reel.first().getAttribute('aria-label'),mobile?/Petite potion, 2/:/Minor potion, 2/);}
    }
    // Reload before acknowledgement; replaying the result never grants it again.
    await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);
    await p.locator('.save-card').filter({hasText:c.label}).locator('.save-controls button').first().click();
    await p.locator('#eventResultOverlay').waitFor({state:'visible'});
    await p.locator('#v16RevealSkip').evaluate(el=>{if(!el.hidden)el.click()});
    await p.waitForFunction(()=>!document.querySelector('#eventResultClose').disabled);await p.locator('#eventResultClose').click();await p.locator('#eventResultOverlay').waitFor({state:'hidden'});
    const after=await read();assert.deepEqual(after.data.food,initial.data.food);assert.deepEqual(after.data.potions,initial.data.potions);assert.deepEqual(after.data.bonuses,initial.data.bonuses);
    assert.ok(c.trap?after.data.tower.event.trapAcknowledged:after.data.tower.event.rewardAcknowledged);
    await p.locator('#menuBtn').click();await openSaves(p);
   }
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('Ursula: animated portrait, Coupe-faim actual combat, suppression badge and reload, bilingual guide and floor-one capture',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Ursula source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Ursula combat';
  Object.assign(f.data.waifus[0],{classId:'ursula',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'paloma-enemy',classId:'paloma',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:72,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{mirror:{startTurn:1,expiresTurn:5}}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Ursula combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/ursula-idle\.mp4/);assert.match(await active.getAttribute('src'),/ursula\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  assert.match(await p.locator('#enemyEffectsLine .is-passive-power').innerText(),/Faim de loup : \+25 %/);
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.match(await p.locator('#specialActionName').innerText(),/Coupe-faim/);await p.locator('[data-combat-action=special]').click();
  const read=async(label)=>(await saves(p,db2)).find(x=>x.label===label+' (import)');
  let slot;for(let i=0;i<100;i++){slot=await read('Ursula combat');if(slot.data.tower.combat.turn===1)break;await new Promise(r=>setTimeout(r,150));}
  assert.equal(slot.data.tower.combat.turn,1);assert.deepEqual(slot.data.tower.combat.effects.enemy.buffBlock,{startTurn:1,expiresTurn:4});assert.equal(slot.data.tower.combat.effects.enemy.mirror,null);assert.equal(slot.data.waifus[0].energy,95);
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Coupe-faim.*3 t/);assert.match(await p.locator('#enemyEffectsLine .is-passive-power').innerText(),/\+0 %/);
  await p.setViewportSize({width:390,height:844});await active.scrollIntoViewIfNeeded();assert.equal(await video.evaluate(v=>v.muted&&v.loop&&v.playsInline),true);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Ursula combat'}).locator('.save-controls button').first().click();
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Coupe-faim/);assert.match(await p.locator('#enemyEffectsLine .is-passive-power').innerText(),/\+0 %/);
  await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Appetite Suppressant/);
  await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();assert.equal(await p.locator('.guide-skill-card').count(),26);
  const guide=p.locator('.guide-skill-card').filter({hasText:'Ursula'});assert.match(await guide.innerText(),/Appetite Suppressant.*next 3 turns/s);await p.locator('#guideBackBtn').click();
  await p.locator('#menuBtn').click();await openSaves(p);
  const cap=structuredClone(base);cap.label='Ursula capture';cap.data.tower.room='event';cap.data.tower.event={type:'combat',state:'pending',enemy:{id:'ursula-enemy',classId:'ursula',level:1,stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:10,energy:100,towerStatBonus:0}};
  await seed(p,cap);await p.locator('.save-card').filter({hasText:'Ursula capture'}).locator('.save-controls button').first().click();await p.evaluate(()=>{Math.random=()=>.01});await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});await openCommands(p,'misc');await p.locator('[data-combat-action=capture]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
  slot=await read('Ursula capture');assert.equal(slot.data.tower.event.state,'captured');assert.equal(slot.data.waifus.length,2);assert.equal(slot.data.waifus[1].classId,'ursula');assert.equal(slot.data.waifus[1].level,1);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Valentina: portrait and animation, Festin maudit in combat, shared badges and save, bilingual guide',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/');await create(p,'Valentina source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Valentina combat';
  Object.assign(f.data.waifus[0],{classId:'valentina',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:60,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'valentina-enemy',classId:'bagarreuse',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Valentina combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const active=p.locator('#activePortrait'),video=p.locator('#activePortraitIdle');await active.scrollIntoViewIfNeeded();
  await video.waitFor({state:'visible',timeout:10000});assert.match(await video.getAttribute('src'),/valentina-idle\.mp4/);assert.match(await active.getAttribute('src'),/valentina\.png/);
  await p.waitForFunction(()=>document.querySelector('#activePortraitIdle')?.currentTime>.25);
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.match(await p.locator('#specialActionName').innerText(),/Festin maudit/);await p.locator('[data-combat-action=special]').click();
  const read=async(label)=>(await saves(p,db2)).find(x=>x.label===label+' (import)');
  let slot;for(let i=0;i<100;i++){slot=await read('Valentina combat');if(slot.data.tower.combat.turn===1)break;await new Promise(r=>setTimeout(r,150));}
  assert.equal(slot.data.waifus[0].energy,95);for(const side of ['player','enemy'])assert.deepEqual(slot.data.tower.combat.effects[side].cursedFeast,{startTurn:2,expiresTurn:4});
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Festin maudit.*3 t/);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Valentina combat'}).locator('.save-controls button').first().click();
  await p.locator('.masthead-controls [data-belimon-lang=en]').click();await p.waitForFunction(()=>document.documentElement.lang==='en');
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Cursed Feast.*3 turns/);
  await p.setViewportSize({width:390,height:844});await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();assert.equal(await p.locator('.guide-skill-card').count(),26);
  assert.match(await p.locator('.guide-skill-card').filter({hasText:'Valentina'}).innerText(),/Cursed Feast.*40% Constitution/s);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Skill duration balance: Keïla protection expires on cast, correct journal and bilingual guide',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Duration source','epeiste');
  await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  for(const [name,pattern] of [['Célia',/for 3 turns/],['Daniela',/for 3 turns/],['Keïla',/casting turn only/],['Rina',/for 5 turns/],['Iris',/for 5 turns/],['Gwenaëlle',/for 5 turns/]])assert.match(await p.locator('.guide-skill-card').filter({has:p.locator('.guide-class-name').filter({hasText:new RegExp('^'+name+'$','i')})}).innerText(),pattern);
  await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const f=structuredClone((await saves(p,db2))[0]);f.label='Keila duration';
  Object.assign(f.data.waifus[0],{classId:'spectre',stats:{force:12,rapidite:18,constitution:6},maxHp:66,hp:66,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'skill-duration-enemy',classId:'bagarreuse',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Keila duration'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');
  assert.match(await p.locator('#specialActionButton').getAttribute('title'),/casting turn only/);
  await p.locator('[data-combat-action=special]').click();
  let slot;for(let i=0;i<100;i++){slot=(await saves(p,db2)).find(x=>x.label==='Keila duration (import)');if(slot.data.tower.combat.turn===1)break;await new Promise(r=>setTimeout(r,150));}
  assert.equal(slot.data.tower.combat.turn,1);assert.equal(slot.data.tower.combat.effects.player.intangible,null);
  assert.match(slot.data.tower.combat.turnReport.player.lines.join(' '),/esquive garantie pendant ce tour uniquement/);
  assert.equal(await p.locator('[data-combat-action=special]').isDisabled(),true);
  assert.doesNotMatch(await p.locator('#playerEffectsLine').innerText(),/Intangible/i);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Wendy: Tequila Shot real combat, linked badges, recast and timed Restoration KO without deadlock',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Wendy source','epeiste');await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  assert.match(await p.locator('.guide-skill-card').filter({hasText:'Wendy'}).innerText(),/Tequila Shot.*100%.*next 3 turns/s);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Wendy combat';
  Object.assign(f.data.waifus[0],{classId:'wendy',stats:{force:18,rapidite:6,constitution:12},maxHp:60,hp:30,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'wendy-enemy',classId:'bagarreuse',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:65,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Wendy combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#activePortrait').scrollIntoViewIfNeeded();assert.match(await p.locator('#activePortrait').getAttribute('src'),/wendy\.png/);await p.locator('#activePortraitIdle').waitFor({state:'visible'});assert.match(await p.locator('#activePortraitIdle').getAttribute('src'),/wendy-idle\.mp4/);
  const read=async(label)=>(await saves(p,db2)).find(x=>x.label===label+' (import)');
  const waitTurn=async(n)=>{for(let i=0;i<100;i++){const slot=await read('Wendy combat');if(slot.data.tower.combat.turn===n)return slot;await new Promise(r=>setTimeout(r,150));}assert.fail('turn '+n)};
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.equal(await p.locator('#specialActionName').innerText(),'Tequila Shot');await p.locator('[data-combat-action=special]').click();let slot=await waitTurn(1);
  for(const side of ['player','enemy'])assert.deepEqual(slot.data.tower.combat.effects[side].inversion,{startTurn:2,expiresTurn:4});
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Tequila Shot.*3 turns/);
  const hp=slot.data.tower.event.enemy.hp;await openCommands(p,'combat');await p.locator('[data-combat-action=special]').click();slot=await waitTurn(2);
  assert.ok(slot.data.tower.event.enemy.hp>hp);for(const side of ['player','enemy'])assert.deepEqual(slot.data.tower.combat.effects[side].inversion,{startTurn:2,expiresTurn:5});
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Wendy combat'}).locator('.save-controls button').first().click();
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Tequila Shot/);
  await p.locator('#menuBtn').click();await openSaves(p);
  const ko=structuredClone(f);ko.label='Inverted Restoration';ko.data.tower.event.enemy.hp=1;ko.data.tower.combat.turn=1;ko.data.tower.combat.effects={player:{inversion:{startTurn:2,expiresTurn:4}},enemy:{inversion:{startTurn:2,expiresTurn:4},restoration:{startTurn:2,expiresTurn:4,nextTickAt:0,carry:0}}};
  await seed(p,ko);await p.locator('.save-card').filter({hasText:'Inverted Restoration'}).locator('.save-controls button').first().click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:15000});
  const ended=await read('Inverted Restoration');assert.equal(ended.data.tower.event.state,'won');assert.equal(ended.data.tower.event.enemy.hp,0);assert.match(ended.data.tower.combat.lastMessage,/Restauration/);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('starter picker offers only Anaïs, Bethy and Fanny on mobile and desktop, existing owned Célia still playable',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await p.locator('#newGameBtn').click();
  const ids=async()=>p.locator('#classPicker [data-class-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.classId));
  assert.deepEqual(await ids(),['griffeuse','epeiste','archere_arcanique']);assert.match(await p.locator('#createScreen').innerText(),/3 WAIFUS/i);
  await p.setViewportSize({width:1350,height:950});assert.deepEqual(await ids(),['griffeuse','epeiste','archere_arcanique']);
  await p.locator('#partyName').fill('Three starters');await p.locator('#playerName').fill('Testeur');
  await p.locator('[data-class-id=archere_arcanique]').click();await p.locator('#createForm [type=submit]').click();await p.locator('#playScreen').waitFor({state:'visible'});
  const base=(await saves(p,db2))[0];assert.equal(base.data.waifus[0].classId,'archere_arcanique');
  await p.locator('#menuBtn').click();await openSaves(p);
  const old=structuredClone(base);old.label='Old Celia starter';Object.assign(old.data.waifus[0],{classId:'occultiste',hp:30});await seed(p,old);await p.locator('.save-card').filter({hasText:'Old Celia starter'}).locator('.save-controls button').first().click();await p.locator('#playScreen').waitFor({state:'visible'});
  assert.match(await p.locator('#activePortrait').getAttribute('src'),/occultiste\.png/);assert.equal((await saves(p,db2)).find(x=>x.label==='Old Celia starter (import)').data.waifus[0].hp,30);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('rose theme is exclusive to V2, throughout menus and game, on PC and mobile',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const p=await b.newPage({viewport,reducedMotion:'reduce'});const errors=[];const missing=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
   const css=(selector,prop)=>p.locator(selector).first().evaluate((el,prop)=>getComputedStyle(el)[prop],prop);
   const accent='rgb(255, 182, 217)';
   const withinViewport=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await boot(p,url+'/');
   assert.equal(await p.locator('#homeScreen .belimon-launch-brand').innerText(),'BELIMON 1');
   assert.equal(await css('#homeScreen .belimon-launch-brand','color'),'rgb(255, 202, 118)');
   assert.equal(await p.locator('link[href*="theme-rose"]').count(),0);
   await withinViewport();await p.locator('#homeQuitBtn').click();await p.locator('[data-belimon-edition="2"]').click();
   await p.locator('#homeScreen').waitFor({state:'visible'});
   assert.equal(await p.locator('#homeScreen .belimon-launch-brand').innerText(),'BELIMON 2');
   assert.equal(await css('#homeScreen .belimon-launch-brand','color'),accent);
   assert.match(await css('#newGameBtn','backgroundImage'),/249, 164, 205/);
   await withinViewport();
   await p.locator('#homeSettingsBtn').click();await p.locator('#audioOverlay').waitFor({state:'visible'});
   assert.equal(await css('#audioOverlay .modal .overline','color'),accent);
   await p.locator('#audioDoneBtn').click();
   await p.addInitScript(()=>{Math.random=()=>0.01;});
   await create(p,'Rose','epeiste');
   assert.match(await css('#tabTour','backgroundImage'),/249, 164, 205/);
   assert.equal(await css('#homeCardTitle','color'),accent);
   await withinViewport();
   for(const tab of ['Waifus','Bonus','Boutique','Hopital','Renaissance']){
    await p.locator('#tab'+tab).click();await p.locator('#pane'+tab).waitFor({state:'visible'});
    assert.match(await css('#tab'+tab,'backgroundImage'),/249, 164, 205/);
    await withinViewport();
   }
   await p.locator('#tabBoutique').click();assert.match(await css('.shop-card','backgroundImage'),/67, 42, 64/);
   await p.locator('#shopSellTab').click();assert.match(await css('#shopSellTab','backgroundImage'),/249, 164, 205/);
   await p.locator('#tabWaifus').click();await p.locator('.owned-card').first().click();await p.locator('#waifuDetailOverlay').waitFor({state:'visible'});
   assert.match(await css('#detailView','backgroundImage'),/249, 164, 205/);await p.locator('#detailClose').click();
   await p.locator('#openGuideBtn').click();await p.locator('#guideScreen').waitFor({state:'visible'});
   assert.match(await css('.guide-tab.is-selected','backgroundImage'),/249, 164, 205/);
   await withinViewport();await p.locator('#guideBackBtn').click();await p.locator('#tabTour').click();
   await p.evaluate(()=>{Math.random=()=>.01;});await p.locator('#advanceBtn').click();await p.locator('#eventAnnouncement').waitFor({state:'hidden'});await p.locator('#startCombatBtn').click();
   await p.locator('#combatActionsGrid').waitFor({state:'visible'});
   assert.match(await css('#playerCombatCard .meter-fill.hp','backgroundImage'),/187, 38, 63/);
   assert.match(await css('#playerCombatCard .meter-fill.energy','backgroundImage'),/211, 136, 19/);
   await p.locator('#combatAutoButton').click();
   await p.locator('#combatAutoButton[aria-pressed=true]').waitFor({state:'visible'});
   assert.match(await css('#combatAutoButton','backgroundImage'),/20, 88, 64/);
   await p.locator('#combatAutoButton').click();

   await withinViewport();assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);await p.close();
  }
 }finally{await b.close();await new Promise(r=>s.close(r));}
});

test('private catalogue gate is V2 main menu only and locks again when settings close',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/');await p.locator('#homeSettingsBtn').click();assert.equal(await p.locator('#catalogueBtn').count(),0);await p.locator('#audioDoneBtn').click();
  await p.locator('#homeQuitBtn').click();await p.locator('[data-belimon-edition="2"]').click();await p.locator('#homeScreen').waitFor({state:'visible'});
  await p.locator('#homeSettingsBtn').click();assert.ok(await p.locator('#catalogueBtn').isVisible());assert.equal(await p.locator('#catalogueLinks a[href]').count(),0);
  await p.locator('#catalogueBtn').click();assert.ok(await p.locator('#catalogueCode').isVisible());
  await p.locator('#catalogueCode').fill('incorrect-code');await p.locator('#catalogueUnlock').click();await p.locator('#catalogueStatus[data-error=true]').waitFor({state:'visible'});
  assert.equal(await p.locator('#catalogueLinks a[href]').count(),0);assert.equal(await p.locator('#catalogueCode').inputValue(),'');
  if(process.env.BELIMON_CATALOGUE_TEST_CODE){
   await p.locator('#catalogueCode').fill(process.env.BELIMON_CATALOGUE_TEST_CODE);await p.locator('#catalogueUnlock').click();
   await p.locator('#catalogueLinks').waitFor({state:'visible'});
   const urls=await p.locator('#catalogueLinks a[href]').evaluateAll(els=>els.map(e=>new URL(e.href)));
   assert.equal(urls.length,2);
   for(const a of await p.locator('#catalogueLinks a[href]').evaluateAll(els=>els.map(e=>({href:e.href,target:e.target,rel:e.rel})))){
    const u=new URL(a.href);assert.equal(u.origin,'https://chatgpt.com');assert.equal(u.pathname,'/library');assert.ok(u.searchParams.get('file_id'));assert.equal(a.target,'_blank');assert.match(a.rel,/noopener/);
   }
   assert.equal(await p.locator('#catalogueCode').inputValue(),'');
  }
  await p.locator('#audioDoneBtn').click();await p.locator('#homeSettingsBtn').click();
  assert.equal(await p.locator('#catalogueLinks a[href]').count(),0);assert.equal(await p.locator('#catalogueCode').isVisible(),false);
  await p.locator('#audioDoneBtn').click();await create(p,'Catalogue test','epeiste');
  await p.locator('#audioSettingsBtn').click();assert.equal(await p.locator('#catalogueBtn').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Ziyi: Mutual Gaining portrait, skill, paired damage and saved link on mobile',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Ziyi source','epeiste');await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  assert.match(await p.locator('.guide-skill-card').filter({hasText:'Ziyi'}).innerText(),/Mutual Gaining.*100%.*next 3 turns/s);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Ziyi combat';
  Object.assign(f.data.waifus[0],{classId:'ziyi',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'ziyi-enemy',classId:'bagarreuse',maxHp:96,hp:96,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Ziyi combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#activePortrait').scrollIntoViewIfNeeded();assert.match(await p.locator('#activePortrait').getAttribute('src'),/ziyi\.png/);await p.locator('#activePortraitIdle').waitFor({state:'visible'});assert.match(await p.locator('#activePortraitIdle').getAttribute('src'),/ziyi-idle\.mp4/);
  const read=async()=>(await saves(p,db2)).find(x=>x.label==='Ziyi combat (import)');
  const waitTurn=async(n)=>{for(let i=0;i<100;i++){const slot=await read();if(slot.data.tower.combat.turn===n)return slot;await new Promise(r=>setTimeout(r,150));}assert.fail('turn '+n)};
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.equal(await p.locator('#specialActionName').innerText(),'Mutual Gaining');await p.locator('[data-combat-action=special]').click();let slot=await waitTurn(1);
  for(const side of ['player','enemy'])assert.deepEqual(slot.data.tower.combat.effects[side].mutualGaining,{startTurn:2,expiresTurn:4});
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Mutual Gaining.*3 turns/);
  const pHp=slot.data.waifus[0].hp,eHp=slot.data.tower.event.enemy.hp;await openCommands(p,'combat');await p.locator('[data-combat-action=special]').click();slot=await waitTurn(2);
  assert.ok(pHp>slot.data.waifus[0].hp);assert.equal(pHp-slot.data.waifus[0].hp,eHp-slot.data.tower.event.enemy.hp);
  assert.match(slot.data.tower.combat.lastMessage,/Prise mutuelle.*perd \d+ PV par le lien/);
  for(const side of ['player','enemy'])assert.deepEqual(slot.data.tower.combat.effects[side].mutualGaining,{startTurn:2,expiresTurn:5});
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Ziyi combat'}).locator('.save-controls button').first().click();
  for(const id of ['#playerEffectsLine','#enemyEffectsLine'])assert.match(await p.locator(id).innerText(),/Mutual Gaining/);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Xia: Overstuffed portrait, five hits and technical KO with persistence',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Xia source','epeiste');await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  assert.match(await p.locator('.guide-skill-card').filter({hasText:'Xia'}).innerText(),/Overstuffed.*20%.*3 turns.*technical knockout/s);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Xia combat';
  Object.assign(f.data.waifus[0],{classId:'xia',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'xia-enemy',classId:'bagarreuse',maxHp:96,hp:96,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Xia combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#activePortrait').scrollIntoViewIfNeeded();assert.match(await p.locator('#activePortrait').getAttribute('src'),/xia\.png/);await p.locator('#activePortraitIdle').waitFor({state:'visible'});assert.match(await p.locator('#activePortraitIdle').getAttribute('src'),/xia-idle\.mp4/);
  const read=async()=>(await saves(p,db2)).find(x=>x.label==='Xia combat (import)');
  const waitTurn=async(n)=>{for(let i=0;i<100;i++){const slot=await read();if(slot?.data.tower.combat?.turn===n)return slot;await new Promise(r=>setTimeout(r,150));}assert.fail('turn '+n)};
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.equal(await p.locator('#specialActionName').innerText(),'Overstuffed');await p.locator('[data-combat-action=special]').click();let slot=await waitTurn(1);
  assert.deepEqual(slot.data.tower.combat.effects.enemy.surcharge,{startTurn:1,expiresTurn:4,base:12,stacks:1});
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Overstuffed \+20% STR.*3 turns/);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Xia combat'}).locator('.save-controls button').first().click();
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Overstuffed \+20% STR/);await p.evaluate(()=>{Math.random=()=>.99});
  for(let n=2;n<=5;n++){
   await openCommands(p,'combat');await p.locator('[data-combat-action=light]').click();slot=await waitTurn(n);
   if(n<5){assert.equal(slot.data.tower.combat.effects.enemy.surcharge.stacks,n);assert.equal(slot.data.tower.combat.effects.enemy.surcharge.expiresTurn,n+3);assert.ok(slot.data.tower.event.enemy.hp>0);}
  }
  assert.equal(slot.data.tower.event.state,'won');assert.equal(slot.data.tower.event.enemy.hp,0);assert.match(slot.data.tower.combat.lastMessage,/KO technique/);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('Yuna: Hefty Bill linked live-second bonuses and regular attack damage, reload on mobile',{timeout:120000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,url+'/v2/','en');await create(p,'Yuna source','epeiste');await p.locator('#openGuideBtn').click();await p.locator('[data-guide-tab=competences]').click();
  assert.match(await p.locator('.guide-skill-card').filter({hasText:'Yuna'}).innerText(),/Hefty Bill.*2%.*50%.*100%/s);await p.locator('#guideBackBtn').click();await p.locator('#menuBtn').click();await openSaves(p);
  const base=(await saves(p,db2))[0],f=structuredClone(base);f.label='Yuna combat';
  Object.assign(f.data.waifus[0],{classId:'yuna',stats:{force:12,rapidite:12,constitution:12},maxHp:78,hp:78,energy:100});
  f.data.tower.room='event';f.data.tower.event={type:'combat',state:'fighting',enemy:{...f.data.waifus[0],id:'yuna-enemy',classId:'bagarreuse',stats:{force:12,rapidite:6,constitution:18},maxHp:96,hp:96,towerStatBonus:0}};
  f.data.tower.combat={turn:0,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Yuna combat'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  await p.locator('#activePortrait').scrollIntoViewIfNeeded();assert.match(await p.locator('#activePortrait').getAttribute('src'),/yuna\.png/);await p.locator('#activePortraitIdle').waitFor({state:'visible'});assert.match(await p.locator('#activePortraitIdle').getAttribute('src'),/yuna-idle\.mp4/);
  const read=async()=>(await saves(p,db2)).find(x=>x.label==='Yuna combat (import)');
  const waitTurn=async(n)=>{for(let i=0;i<100;i++){const slot=await read();if(slot?.data.tower.combat?.turn===n)return slot;await new Promise(r=>setTimeout(r,150));}assert.fail('turn '+n)};
  await p.evaluate(()=>{Math.random=()=>.99});await openCommands(p,'combat');assert.equal(await p.locator('#specialActionName').innerText(),'Hefty Bill');await p.locator('[data-combat-action=special]').click();let slot=await waitTurn(1);
  assert.equal(slot.data.tower.combat.effects.player.billGain.link,slot.data.tower.combat.effects.enemy.billBoost.link);
  for(let i=0;i<60;i++){slot=await read();if(slot.data.tower.combat.effects.enemy.billBoost.percent>=2)break;await new Promise(r=>setTimeout(r,100));}
  const percent=slot.data.tower.combat.effects.enemy.billBoost.percent;assert.ok(percent>=2);assert.ok(percent<=50);
  assert.match(await p.locator('#playerEffectsLine').innerText(),/Hefty Bill: damage \+\d+%/);
  assert.match(await p.locator('#enemyEffectsLine').innerText(),/Hefty Bill: stats \+\d+%/);
  await openCommands(p,'combat');await p.locator('[data-combat-action=light]').click();slot=await waitTurn(2);assert.match(slot.data.tower.combat.turnReport.player.lines.join(' '),/Addition salée : bonus de dégâts \+\d+ %/);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Yuna combat'}).locator('.save-controls button').first().click();
  assert.match(await p.locator('#playerEffectsLine').innerText(),/Hefty Bill/);
  assert.ok((await read()).data.tower.combat.effects.enemy.billBoost.percent>=percent);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
test('legacy saved encounter keeps original enemy level, health and reward despite level bands',{timeout:90000},async()=>{
 const {s,url}=await server();const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>.01;});
  await boot(p,url+'/v2/','en');await create(p,'Legacy source','epeiste');await p.locator('#menuBtn').click();await openSaves(p);
  const f=structuredClone((await saves(p,db2))[0]);f.label='Legacy floor 20';
  Object.assign(f.data.waifus[0],{level:100,xp:0,stats:{force:612,rapidite:204,constitution:408},maxHp:2448,hp:2448});
  f.data.tower.floor=f.data.tower.record=20;f.data.tower.room='event';
  const enemy={...f.data.waifus[0],id:'legacy-enemy',classId:'epeiste',level:20,stats:{force:132,rapidite:44,constitution:88},maxHp:528,hp:300,energy:70,towerStatBonus:0};
  f.data.tower.event={type:'combat',state:'fighting',enemy};
  f.data.tower.combat={turn:1,lastMessage:'Le combat commence !',usedHeroIds:[f.data.activeWaifuId],knockedOutIds:[],effects:{player:{},enemy:{}}};
  await seed(p,f);await p.locator('.save-card').filter({hasText:'Legacy floor 20'}).locator('.save-controls button').first().click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  const read=async()=>(await saves(p,db2)).find(x=>x.label==='Legacy floor 20 (import)');
  assert.deepEqual((await read()).data.tower.event.enemy,enemy);
  assert.match(await p.locator('#eventRank').innerText(),/Lv\. 20/);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);await openSaves(p);await p.locator('.save-card').filter({hasText:'Legacy floor 20'}).locator('.save-controls button').first().click();
  assert.deepEqual((await read()).data.tower.event.enemy,enemy);
  await openCommands(p,'combat');await p.locator('[data-combat-action=heavy]').click();await p.locator('#eventResultOverlay').waitFor({state:'visible',timeout:20000});
  const slot=await read();assert.equal(slot.data.tower.event.reward.food.small,40);assert.equal(slot.data.food.small,40);assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>s.close(r));}
});
