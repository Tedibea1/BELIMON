const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','traps','combat-ui','capture'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat, UI=window.BellymonCombatUI, CAP=window.BellymonCapture;
const h=(classId,force=20,rapidite=0,hp=100)=>({classId,hp,maxHp:100,energy:100,stats:{force,rapidite,constitution:0}});
const rng=()=>.99;
const info=(turn=1,action='special',p='griffeuse',e='mei')=>({turn,action,playerName:'Anaïs',enemyName:'Mei',playerClass:p,enemyClass:e});
test('engine reports keep each side and status separate even when the enemy acts first',()=>{
 const r=C.resolveTurn(h('griffeuse',20,10),h('mei',20,40),'special',{},rng,{turn:2,enemyAction:'special'});
 assert.deepEqual(r.order,['enemy','player']);
 const report=UI.makeTurnReport(r,info(2));
 assert.equal(report.turn,2);assert.equal(report.player.name,'Anaïs');assert.equal(report.enemy.name,'Mei');
 assert.equal(report.player.action,'Coup de couteau');assert.equal(report.enemy.action,'Seconde portion');
 assert.match(report.player.lines.join(' '),/Coup de couteau/);
 assert.match(report.player.lines.join(' '),/5 points d’énergie/);
 assert.match(report.enemy.lines.join(' '),/Seconde portion/);
 assert.match(report.enemy.lines.join(' '),/cible marquée/);
 assert.ok(!report.player.lines.some(x=>x.includes('cible marquée')));
 assert.deepEqual(r.summary,[r.reports.player.join(' '),r.reports.enemy.join(' ')].join('\n'));
 assert.ok(UI.validTurnReport(report,2));
});
test('KO before action is disclosed without falsely charging energy; defense and timeout explicit',()=>{
 const r=C.resolveTurn(h('griffeuse',20,0,10),h('mei',40,100),'special',{},rng,{turn:1,enemyAction:'light'});
 const report=UI.makeTurnReport(r,info());
 assert.match(report.player.lines.join(' '),/KO avant de pouvoir agir/);assert.ok(!report.player.lines.some(x=>x.includes('dépense')));
 const d=C.resolveTurn(h('griffeuse'),h('mei'),'defend',{},rng,{turn:1,enemyAction:'idle'});
 const guard=UI.makeTurnReport(d,info(1,'defend'));
 assert.equal(guard.player.action,'Défense');assert.match(guard.player.lines[0],/se protège/);
 assert.equal(guard.enemy.action,'Temps écoulé');assert.match(guard.enemy.lines[0],/n’agit pas/);
});
test('failed capture, successful capture and voluntary relay have accurate independent reports',()=>{
 const p=h('griffeuse'),e=h('mei');
 let r=CAP.attempt(p,e,{},()=>.99,{turn:1,enemyAction:'light'});
 let report=UI.makeTurnReport(r,info(1,'capture'));
 assert.match(report.player.lines[0],/Capture échouée/);assert.match(report.enemy.lines.join(' '),/attaque légère/);
 assert.ok(!report.player.lines.join(' ').includes('temps écoulé'));
 r=CAP.attempt(p,e,{},()=>0,{turn:2,enemyAction:'light'});report=UI.makeTurnReport(r,info(2,'capture'));
 assert.match(report.player.lines[0],/Capture réussie/);assert.equal(report.enemy.action,'Aucune action');assert.match(report.enemy.lines[0],/capturée/);
 r=C.resolveTurn(h('epeiste'),e,'idle',{},rng,{turn:3,enemyAction:'light'});
 report=UI.makeTurnReport(r,{...info(3,'switch','epeiste'),playerName:'Anaïs → Bethy',switchMessage:'Anaïs est rappelée. Bethy prend le relais.'});
 assert.equal(report.player.action,'Changer de waifu');assert.match(report.player.lines.join(' '),/Bethy prend le relais/);assert.ok(!report.player.lines.join(' ').includes('temps écoulé'));
 assert.match(report.enemy.lines.join(' '),/attaque légère/);
});
test('saved reports reload exactly, old saves split existing summary without inventing actions',()=>{
 const r=C.resolveTurn(h('griffeuse'),h('mei'),'light',{},rng,{turn:1,enemyAction:'defend'});
 const report=UI.makeTurnReport(r,info(1,'light'));
 assert.deepEqual(UI.readTurnReport({turn:1,turnReport:JSON.parse(JSON.stringify(report))},'other player','other enemy'),report);
 const old=UI.readTurnReport({turn:2,lastMessage:'Ta waifu lance une attaque légère : 12 dégâts.\nL’adversaire se protège.'},'Anaïs','Mei');
 assert.deepEqual(old.player.lines,['Ta waifu lance une attaque légère : 12 dégâts.']);
 assert.deepEqual(old.enemy.lines,['L’adversaire se protège.']);
 assert.equal(UI.readTurnReport({turn:0,lastMessage:'Le combat commence !'},'Anaïs','Mei').turn,0);
 assert.equal(UI.validTurnReport({turn:1,player:{name:'x',action:'a',lines:[{}]},enemy:report.enemy},1),false);
});
test('desktop journal retains newest three distinct grouped turns in descending order',()=>{
 const battle={turn:0};
 for(let turn=1;turn<=5;turn++){
  const r=C.resolveTurn(h('griffeuse'),h('mei'),'light',{},rng,{turn,enemyAction:'defend'});
  battle.turn=turn;UI.recordTurnReport(battle,UI.makeTurnReport(r,info(turn,'light')));
 }
 assert.deepEqual(UI.readTurnHistory(battle,'Anaïs','Mei').map(r=>r.turn),[5,4,3]);
 const saved=JSON.parse(JSON.stringify(battle));
 assert.deepEqual(UI.readTurnHistory(saved,'Anaïs','Mei'),UI.readTurnHistory(battle,'Anaïs','Mei'));
 assert.equal(UI.validTurnHistory(saved.previousTurnReports,5),true);
 assert.equal(UI.validTurnHistory([saved.previousTurnReports[0],saved.previousTurnReports[0]],5),false);
 UI.recordTurnReport(battle,battle.turnReport);
 assert.deepEqual(UI.readTurnHistory(battle,'Anaïs','Mei').map(r=>r.turn),[5,4,3]);
});
test('Vapeur furtive report includes the actual intangible protection, not only its strike',()=>{
 const r=C.resolveTurn(h('spectre'),h('mei'),'special',{},rng,{turn:2,enemyAction:'light'});
 assert.equal(r.effects.player.intangible,null);
 const report=UI.makeTurnReport(r,info(2,'special','spectre'));
 assert.match(report.player.lines.join(' '),/esquive garantie pendant ce tour uniquement/);
});
