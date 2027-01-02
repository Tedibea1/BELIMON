const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','traps','combat-ui'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,UI=window.BellymonCombatUI;
const hero=(classId,rapidite=0)=>({classId,hp:1000,maxHp:1000,energy:100,stats:{force:20,rapidite,constitution:0}});
const run=(p,e,a,turn=1,effects={},enemyAction='idle')=>C.resolveTurn(p,e,a,{},()=>.99,{turn,effects,enemyAction});
test('Indigestion and Digestion lente expire after three turns including activation, refresh without stacking',()=>{
 for(const [id,key] of [['occultiste','curse'],['bagarreuse','siphon']]){
   const first=run(hero(id),hero('epeiste'),'special',1);
   assert.equal(first.effects.enemy[key].expiresTurn,3);
   const second=run(first.player,first.enemy,'idle',2,first.effects);
   assert.ok(second.effects.enemy[key]);
   assert.equal(run(second.player,second.enemy,'idle',3,second.effects).effects.enemy[key],null);
   if(key==='curse')second.effects.enemy.curse.percent=24;
   const refresh=run(second.player,second.enemy,'special',3,second.effects);
   assert.equal(refresh.effects.enemy[key].expiresTurn,5);
   if(key==='curse')assert.equal(refresh.effects.enemy.curse.percent,24);
   const opponent=run(hero('epeiste'),hero(id),'idle',1,{},'special');
   assert.equal(opponent.effects.player[key].expiresTurn,3);
 }
});
test('Vapeur furtive protects only the casting turn even if the enemy acts first; cooldown remains',()=>{
 for(const speed of [0,100]){
   const first=run(hero('spectre',speed),hero('epeiste',50),'special',1,{},'light');
   assert.equal(first.details.enemy.dodged,true);assert.equal(first.player.hp,1000);
   assert.equal(first.effects.player.intangible,null);
   assert.equal(C.canUseSpecial(first.player,95,2,first.effects.player),false);
   assert.equal(C.canUseSpecial(first.player,95,3,first.effects.player),false);
   assert.equal(C.canUseSpecial(first.player,95,4,first.effects.player),true);
   const report=UI.makeTurnReport(first,{turn:1,action:'special',playerClass:'spectre',enemyClass:'epeiste'});
   assert.match(report.player.lines.join(' '),/esquive garantie pendant ce tour uniquement/);
   assert.equal(UI.describe({turn:1,effects:first.effects}).sides.player.some(x=>x.label.includes('Intangible')),false);
   const next=run(first.player,first.enemy,'idle',2,first.effects,'light');
   assert.equal(next.details.enemy.dodged,false);assert.ok(next.player.hp<first.player.hp);
 }
 const opponent=run(hero('epeiste',100),hero('spectre'),'light',1,{},'special');
 assert.equal(opponent.details.player.dodged,true);assert.equal(opponent.effects.enemy.intangible,null);
});
test('non-attacking shields and debuff protection last five turns including activation',()=>{
 for(const [id,key] of [['rina','mistClone'],['nemesis','mirror'],['exorciste','purification']]){
   const first=run(hero(id),hero('epeiste'),'special');
   assert.equal(first.effects.player[key].expiresTurn,5);
   assert.ok(run(first.player,first.enemy,'idle',4,first.effects).effects.player[key]);
   assert.equal(run(first.player,first.enemy,'idle',5,first.effects).effects.player[key],null);
 }
});
