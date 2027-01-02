const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay;
const h=(classId,hp=10000,force=100,rapidite=0)=>({classId,hp,maxHp:10000,energy:100,stats:{force,rapidite,constitution:0}});
const run=(p,e,a='special',fx={},t=1,ea='idle',rng=()=>.99,bonuses={})=>C.resolveTurn(p,e,a,bonuses,rng,{turn:t,effects:fx,enemyAction:ea});
const mark=(stacks=1,base=100,startTurn=1,expiresTurn=4)=>({stacks,base,startTurn,expiresTurn});
const force=(hero,fx,t=3)=>C.combatStats(hero,{},C.penaltyFor(fx,t)).force;
test('Xia Tank, 1.5 attack, immediately grants exactly 20% of target initial force; fifth hit is technical KO',()=>{
 assert.deepEqual(E.characterStats('xia',1),E.characterStats('bagarreuse',1));
 let r=run(h('xia'),h('epeiste'));assert.equal(r.enemy.hp,9850);assert.equal(r.player.energy,95);
 assert.deepEqual(r.effects.enemy.surcharge,mark());assert.equal(force(r.enemy,r.effects.enemy,2),120);
 assert.match(UI.describe({turn:1,effects:r.effects}).sides.enemy[0].label,/Surcharge.*20.*3 t/);
 for(let t=2;t<=4;t++){
  r=run(r.player,r.enemy,'light',r.effects,t);
  assert.equal(force(r.enemy,r.effects.enemy,t),100+20*t);assert.equal(r.effects.enemy.surcharge.expiresTurn,t+3);
 }
 r=run(r.player,r.enemy,'light',r.effects,5);assert.equal(r.enemy.hp,0);assert.equal(r.result,'won');assert.match(r.reports.player.join(' '),/KO technique/);
});
test('miss and dodge do not start or refresh a surcharge; expire after three turns without a hit',()=>{
 let r=run(h('xia'),h('epeiste',10000,100,60),'special',{},1,'idle',()=>0);assert.equal(r.effects.enemy.surcharge,null);
 r=run(h('xia'),h('epeiste'),'special',{},1);assert.equal(r.effects.enemy.surcharge.stacks,1);
 r=run(r.player,r.enemy,'heavy',r.effects,2,'idle');assert.equal(r.details.player.miss,true);assert.equal(r.effects.enemy.surcharge.expiresTurn,4);
 r=run(r.player,r.enemy,'idle',r.effects,4);assert.equal(r.effects.enemy.surcharge,null);assert.equal(force(r.enemy,r.effects.enemy,5),100);
});
test('snapshot effective initial force independent of later modifiers; no cumulative rounding, low force still takes five hits',()=>{
 let r=run(h('xia'),h('epeiste',10000,13));assert.equal(r.effects.enemy.surcharge.base,13);assert.equal(force(r.enemy,r.effects.enemy,2),16);
 r=run(r.player,r.enemy,'special',r.effects,2);assert.equal(r.effects.enemy.surcharge.stacks,2);assert.equal(force(r.enemy,r.effects.enemy,3),18);
 r=run(r.player,r.enemy,'light',r.effects,3);assert.equal(force(r.enemy,r.effects.enemy,4),21);
 r=run(r.player,r.enemy,'light',r.effects,4);assert.equal(force(r.enemy,r.effects.enemy,5),23);
 r=run(r.player,r.enemy,'light',r.effects,5);assert.equal(r.enemy.hp,0);
});
test('each successful attack increases one stack, regardless of type or critical; cannot reapply twice',()=>{
 const fx={enemy:{surcharge:mark(3)}};
 let r=run(h('xia',10000,100,20),h('epeiste'),'special',fx,2,'idle',()=>0);
 assert.equal(r.details.player.critical,true);assert.equal(r.effects.enemy.surcharge.stacks,4);
 r=run(h('xia'),h('epeiste'),'idle',fx,2,'idle');assert.equal(r.effects.enemy.surcharge.stacks,3);
 assert.equal(C.normalizeEffects({enemy:{surcharge:mark(5)}}).enemy.surcharge,null);
});
test('Coupe-faim and Detox remove the risky bonus and prevent new stacks; Restoration dispels it',()=>{
 for(const classId of ['exorciste','na_eun']){
  const r=run(h('xia'),h(classId),'idle',{enemy:{surcharge:mark(3)}},2,'special');
  assert.equal(r.effects.enemy.surcharge,null);
 }
 let r=run(h('ursula'),h('epeiste'),'special',{enemy:{surcharge:mark(3)}},2);assert.equal(r.effects.enemy.surcharge,null);
 r=run(h('xia'),h('epeiste'),'special',{enemy:{buffBlock:{startTurn:1,expiresTurn:4}}},2);assert.equal(r.effects.enemy.surcharge,null);
 r=run(h('xia'),h('exorciste'),'special',{},1,'special');assert.equal(r.effects.enemy.surcharge,null);
});
test('enemy Xia applies surcharge to player; reserve holds its own stacks, expiry in reserve; allies can build stacks',()=>{
 let r=run(h('epeiste'),h('xia'),'idle',{},1,'special');assert.equal(r.effects.player.surcharge.stacks,1);
 const d={activeWaifuId:'a',waifus:[{id:'a',...r.player},{id:'b',...h('epeiste')}],tower:{combat:{turn:1,usedHeroIds:['a'],reserveEffects:[],effects:r.effects},event:{state:'fighting',enemy:r.enemy}}};
 R.switchTo(d,'b',()=>true);assert.equal(d.tower.combat.effects.player.surcharge,null);assert.equal(R.reserveEffect(d,'a').surcharge.stacks,1);
 R.finishTurn(d,4);assert.equal(R.reserveEffect(d,'a').surcharge,null);
 r=run(h('epeiste'),h('xia'),'light',{enemy:{surcharge:mark(2)}},2);assert.equal(r.effects.enemy.surcharge.stacks,3);
});
test('technical KO is not HP damage to reflect through Prise mutuelle',()=>{
 const fx={player:{mutualGaining:{startTurn:1,expiresTurn:4}},enemy:{mutualGaining:{startTurn:1,expiresTurn:4},surcharge:mark(4)}};
 const r=run(h('xia'),h('epeiste'),'light',fx,2);assert.equal(r.player.hp,9900);assert.equal(r.enemy.hp,0);assert.equal(r.result,'won');
});
test('the target immediately retaliates with the increased Force and AUTO can initiate the special',()=>{
 let r=run(h('xia',10000,100,60),h('epeiste'),'special',{},1,'light');
 assert.equal(r.enemy.hp,9850);assert.equal(r.player.hp,9880);
 assert.equal(window.BellymonAuto.chooseAction(h('xia'),h('epeiste'),1,{},()=>.5),'special');
 assert.equal(C.chooseEnemyAction(100,()=>.5,h('xia'),1,{}),'special');
});
test('a normal hit fully absorbed by a clone still counts; a reflected event does not',()=>{
 const fx={enemy:{surcharge:mark(2),mistClone:{startTurn:1,expiresTurn:4,hp:500,maxHp:500},mirror:{startTurn:1,expiresTurn:4}}};
 const r=run(h('xia'),h('epeiste'),'light',fx,2);
 assert.equal(r.enemy.hp,10000);assert.equal(r.effects.enemy.surcharge.stacks,3);
});
