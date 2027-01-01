const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const name of ['bonuses','combat','traps','combat-ui'])require('../../v2/js/'+name+'.js');
const C=window.TDWCombat,UI=window.BellymonCombatUI;
const h=(classId,hp=100,maxHp=100,force=100,rapidite=0)=>({classId,hp,maxHp,energy:100,stats:{force,rapidite,constitution:0}});
const idle=()=>.99;
test('displayed power uses the existing capped formulas and only the special',()=>{
 for(const [id,hp,bonus,power,damage] of [
  ['quintina',100,0,1,100],['quintina',75,.5,1.5,150],['quintina',50,1,2,200],['quintina',25,1,2,200],
  ['paloma',100,0,1.3,130],['paloma',75,.25,1.625,163],['paloma',50,.5,1.95,195],['paloma',25,.75,2.275,228]
 ]){
  const hero=h(id,hp),enemy=h('epeiste',1000,1000);
  const scaling=C.missingHpScaling(hero);assert.ok(Math.abs(scaling.bonus-bonus)<1e-10);assert.ok(Math.abs(scaling.power-power)<1e-10);
  const r=C.resolveTurn(hero,enemy,'special',{},idle,{turn:1,enemyAction:'idle'});
  assert.equal(r.details.player.damage,damage);assert.deepEqual(r.details.player.scaling,scaling);
  const ordinary=C.resolveTurn(hero,enemy,'light',{},idle,{turn:1,enemyAction:'idle'});
  assert.equal(ordinary.details.player.damage,100);assert.equal(ordinary.details.player.scaling,undefined);
 }
 assert.equal(C.missingHpScaling(h('epeiste')),null);
});
test('HUD shows prospective bonus first for both characters, including zero and not KO',()=>{
 const effects=C.normalizeEffects();effects.player.swordCons=true;effects.player.curse={expiresTurn:5,percent:20};
 const view=UI.describe({turn:1,effects},1,[],{player:h('quintina',75),enemy:h('paloma',50)});
 assert.equal(view.sides.player[0].kind,'passive-power');assert.match(view.sides.player[0].label,/Plat brûlant.*\+50 %/);
 assert.match(view.sides.enemy[0].label,/Faim de loup.*\+50 %/);
 assert.match(view.sides.enemy[0].detail,/Force ×1,95/);
 assert.equal(view.count,4);
 const zero=UI.describe({},1,[],{player:h('paloma'),enemy:h('quintina',0)});
 assert.match(zero.sides.player[0].label,/\+0 %/);assert.equal(zero.sides.enemy.length,0);
});
test('actual used bonus is captured at initiative, and report explains it separately',()=>{
 const p=h('quintina'),e=h('epeiste',1000,1000,25,100);
 const r=C.resolveTurn(p,e,'special',{},idle,{turn:1,enemyAction:'light'});
 assert.deepEqual(r.order,['enemy','player']);
 assert.equal(r.details.player.damage,150);
 assert.equal(r.details.player.scaling.bonus,.5);
 const report=UI.makeTurnReport(r,{turn:1,action:'special',playerClass:'quintina',enemyClass:'epeiste',playerName:'Quintina',enemyName:'Bethy'});
 assert.match(report.player.lines.join(' '),/Bonus de PV manquants.*\+50 %.*Force ×1,5/);
 assert.ok(!report.enemy.lines.some(x=>x.includes('Bonus de PV manquants')));
});
