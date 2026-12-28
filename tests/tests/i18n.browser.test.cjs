/* Run: CHROMIUM_PATH=/path/to/chromium node --test tests/tests/i18n.browser.test.cjs
 * Requires Playwright. Creates synthetic profiles only, locally. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const base='6c524b8bc8cd724affa276845bda0347d90f2ac4';
const {chromium}=require('playwright');
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.wav':'audio/wav'};
function localServer(){
 const original=Object.fromEntries(['index.html','js/game.js'].map(f=>[f,execFileSync('git',['show',base+':'+f],{cwd:root})]));
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'),parts=u.pathname.split('/');
  const mode=parts[1],rel=parts.slice(2).join('/')||'index.html',target=path.resolve(root,rel);
  if(!target.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  try{const data=mode==='stable'&&original[rel]?original[rel]:fs.readFileSync(target);
   res.setHeader('content-type',mime[path.extname(target)]||'application/octet-stream');res.end(data);
  }catch{res.writeHead(404);res.end();}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve({server,origin:'http://127.0.0.1:'+server.address().port})));
}
async function waitStorage(page){await page.waitForFunction(()=>document.querySelector('#saveList')?.children.length>0);}
const saved=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('tour_des_waifus_sauvegardes_v1',1);
 req.onerror=()=>reject(req.error);req.onsuccess=()=>{let db=req.result;const tx=db.transaction('slots','readonly'),get=tx.objectStore('slots').getAll();get.onsuccess=()=>{const result=get.result;db.close();resolve(result)};get.onerror=()=>{db.close();reject(get.error)}};
}));
async function language(page,where,lang){
 await page.locator(where+' [data-belimon-lang='+lang+']').click();
 await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
 if(where==='#belimonLanguageGate' && await page.locator('#belimonVersionGate').isVisible()){await page.locator('[data-belimon-edition="1"]').click();await page.locator('#homeScreen').waitFor({state:'visible'});}
}
async function openSaves(page){if(await page.locator('#homeScreen').isVisible())await page.locator('#loadGameBtn').click();await page.locator('#menuScreen').waitFor({state:'visible'});}
async function boot(page,url){await page.goto(url);await waitStorage(page);}
test('real original save restored, authored names kept, all guides and settings, locale does not write saves',{timeout:90000},async()=>{
 const b=await launch(),{server,origin}=await localServer();
 try{
  const p=await b.newPage({viewport:{width:1440,height:950}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await boot(p,origin+'/stable/index.html');
  await p.locator('#newGameBtn').click();await p.locator('#partyName').fill('Force');await p.locator('#playerName').fill('Évolution');
  await p.locator('[data-class-id=epeiste]').click();await p.locator('#createForm [type=submit]').click();
  await p.locator('#playScreen').waitFor({state:'visible'});
  await p.locator('[data-game-tab=waifus]').click();await p.locator('.owned-card').first().click();await p.locator('#detailRename').click();
  await p.locator('#renameHeroInput').fill('Vitesse');await p.locator('#renameHeroSave').click();
  await p.locator('#renameHeroOverlay').waitFor({state:'hidden'});await p.locator('#detailClose').click();
  await p.locator('#menuBtn').click();await openSaves(p);
  await p.waitForTimeout(150);const old=(await saved(p))[0];
  assert.equal(old.label,'Force');assert.equal(old.data.profile.pseudo,'Évolution');assert.equal(old.data.waifus[0].nickname,'Vitesse');assert.equal(old.data.waifus[0].classId,'epeiste');
  await boot(p,origin+'/translated/index.html');
  await language(p,'#belimonLanguageGate','en');await openSaves(p);
  assert.match(await p.locator('#saveList').innerText(),/Force[\s\S]*Évolution[\s\S]*Vitesse/);
  assert.match(await p.locator('#saveList').innerText(),/Swordswoman/);
  await p.locator('.save-controls button').first().click();
  await p.locator('#playScreen').waitFor({state:'visible'});
  const before=(await saved(p))[0];assert.deepEqual(before,old,'load without a simulation step retains exact original save');
  assert.equal(await p.locator('#playingPlayer').innerText(),'Évolution');assert.equal(await p.locator('#heroCardName').innerText(),'Vitesse');
  for(const [tab,phrase] of Object.entries({tour:'NEXT FLOOR',waifus:'Vitesse',bonus:'PERMANENT UPGRADES',boutique:'Potion shop',hopital:'Tower Hospital'})){
   await p.locator('[data-game-tab='+tab+']').click();assert.ok((await p.locator('#playScreen').innerText()).includes(phrase),tab);
  }
  await p.locator('[data-game-tab=waifus]').click();await p.locator('.owned-card').first().click();
  assert.match(await p.locator('#detailTitle').innerText(),/Vitesse/);
  assert.match(await p.locator('#detailMeta').innerText(),/Swordswoman/);
  await p.locator('#detailClose').click();
  await p.locator('#openGuideBtn').click();
  for(const [tab,phrase] of Object.entries({classes:'CLASS PROFILE',morphologies:'Body types',competences:'Special skills'})){
   await p.locator('[data-guide-tab='+tab+']').click();
   assert.ok((await p.locator('#guideScreen').innerText()).includes(phrase),tab);
  }
  await p.locator('#guideBackBtn').click();await p.locator('#audioSettingsBtn').click();
  assert.match(await p.locator('#audioOverlay').innerText(),/Master volume/);
  await language(p,'#audioOverlay','fr');assert.match(await p.locator('#audioOverlay').innerText(),/Volume général/);
  await language(p,'#audioOverlay','en');await p.locator('#audioDoneBtn').click();
  await language(p,'.masthead-controls','fr');assert.equal((await p.locator('#tabTour').innerText()).trim(),'🏰 Tour');
  await language(p,'.masthead-controls','en');assert.equal((await p.locator('#tabTour').innerText()).trim(),'🏰 Tower');
  assert.deepEqual((await saved(p))[0],before,'language, guide, and settings navigation do not rewrite saves');
  await p.locator('#menuBtn').click();await openSaves(p);await p.reload();await waitStorage(p);await openSaves(p);
  assert.equal(await p.locator('html').getAttribute('lang'),'en');assert.equal(await p.locator('#belimonLanguageGate').isHidden(),true);
  assert.match(await p.locator('#saveList').innerText(),/Force[\s\S]*Évolution[\s\S]*Vitesse/);
  assert.deepEqual(errors,[]);
 }finally{await b.close();await new Promise(r=>server.close(r));}
});

test('direct index: actual combat, canonical French saved journal and live English combat text',{timeout:60000},async()=>{
 const b=await launch();
 try{
  const p=await b.newPage({viewport:{width:1440,height:950}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Pick a combat encounter deterministically; the game engine remains unmodified.
  await p.addInitScript(()=>{Math.random=()=>0.1;});
  await boot(p,'file://'+path.join(root,'index.html'));await language(p,'#belimonLanguageGate','en');
  await p.locator('#newGameBtn').click();await p.locator('#playerName').fill('Test');await p.locator('#createForm [type=submit]').click();await p.locator('#playScreen').waitFor({state:'visible'});
  await p.locator('#advanceBtn').click();
  await p.locator('#eventAnnouncement').waitFor({state:'visible'});
  await p.waitForFunction(()=>document.querySelector('#announcementTitle')?.textContent.trim()==='BATTLE');
  assert.equal((await p.locator('#announcementTitle').innerText()).trim(),'BATTLE');
  await p.locator('#eventAnnouncement').waitFor({state:'hidden'});
  await p.locator('#startCombatBtn').click();await p.locator('#combatActionsGrid').waitFor({state:'visible'});
  assert.match(await p.locator('#specialActionName').innerText(),/Devastating Strike/);
  assert.match(await p.locator('[data-combat-action=light]').innerText(),/Light/);
  await p.locator('[data-combat-action=light]').click();
  await p.waitForFunction(()=>Number(document.querySelector('#turnNumber').textContent)>1,{},{timeout:20000});
  const summary=await p.locator('#desktopJournalHint').innerText();
  assert.match(summary,/attack|dodges|damage|defends|misses|critical/i,summary);
  assert.doesNotMatch(summary,/attaque|dégâts|esquive|se protège/i,summary);
  const slot=(await saved(p))[0];assert.ok(slot.data.tower.combat.turn>=1);
  assert.match(slot.data.tower.combat.lastMessage,/attaque|dégâts|esquive|se protège|rate son coup/i);
  assert.equal(slot.data.waifus[0].classId,'epeiste');
  const example=await p.evaluate(()=>window.BelimonI18n.translate('Ta waifu lance une attaque lourde : 10 dégâts — CRITIQUE ! (défense).'));
  assert.match(example,/heavy attack.*10 damage.*CRITICAL.*guarded/i);
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
});

test('mobile direct index with preference storage blocked',{timeout:30000},async()=>{
 const b=await launch();
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='belimon_ui_language_v1')throw Error('Preference unavailable');return original.call(this,k,v)}});
  await boot(p,'file://'+path.join(root,'index.html'));await language(p,'#belimonLanguageGate','en');
  assert.match(await p.locator('#newGameBtn').innerText(),/New game/);
  await p.locator('#homeSettingsBtn').click();await language(p,'#audioOverlay','fr');await p.locator('#audioDoneBtn').click();assert.match(await p.locator('#newGameBtn').innerText(),/Créer une partie/);
  await p.locator('#homeSettingsBtn').click();await language(p,'#audioOverlay','en');await p.locator('#audioDoneBtn').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');
 }finally{await b.close();}
});

test('chest and trap reveal presentation translated without changing stored event types',{timeout:60000},async()=>{
 const b=await launch();
 try{
  for(const [roll,type,title] of [[0.75,'chest','CHEST OPENED'],[0.95,'trap','TRAPPED CHEST!']]){
   const p=await b.newPage({viewport:{width:1280,height:850}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(roll=>{Math.random=()=>roll;},roll);
   await boot(p,'file://'+path.join(root,'index.html'));await language(p,'#belimonLanguageGate','en');
   await p.locator('#newGameBtn').click();await p.locator('#playerName').fill('Test');await p.locator('#createForm [type=submit]').click();
   await p.locator('#playScreen').waitFor({state:'visible'});
   await p.locator('#advanceBtn').click();await p.locator('#eventResultOverlay').waitFor({state:'visible'});
   const skip=p.locator('#v16RevealSkip');
   if(await skip.isVisible()){assert.match(await skip.innerText(),/Skip animation/);if(type==='trap')assert.match(await p.locator('#v16Showcase').innerText(),/CURSE WHEEL/);await skip.click();}
   await p.waitForFunction(()=>!document.querySelector('#eventResultClose').disabled);
   assert.equal((await p.locator('#eventResultTitle').textContent()).trim(),title);
   await p.locator('#eventResultClose').waitFor({state:'visible'});
   const slot=(await saved(p))[0];assert.equal(slot.data.tower.event.type,type);
   if(type==='trap')assert.match(await p.locator('#eventResultText').innerText(),/next 2 floors/);
   assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await b.close();}
});

