const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay;
const h=(classId,hp=500,force=100,rapidite=0)=>({classId,hp,maxHp:1000,energy:100,stats:{force,rapidite,constitution:0}});
const run=(p,e,a='special',fx={},t=1,ea='idle',rng=()=>.99)=>C.resolveTurn(p,e,a,{},rng,{turn:t,effects:fx,enemyAction:ea});
const dur=(startTurn=2,expiresTurn=4)=>({startTurn,expiresTurn});
const pair=(start=2,end=4)=>({player:{mutualGaining:dur(start,end)},enemy:{mutualGaining:dur(start,end)}});
test('Ziyi Tank: 1.5 initial hit, no shared damage until the following three turns; refresh once',()=>{
 assert.deepEqual(E.characterStats('ziyi',1),E.characterStats('bagarreuse',1));
 let r=run(h('ziyi'),h('epeiste'));assert.equal(r.enemy.hp,350);assert.equal(r.player.hp,500);assert.equal(r.player.energy,95);
 for(const side of ['player','enemy']){assert.deepEqual(r.effects[side].mutualGaining,dur());assert.match(UI.describe({turn:1,effects:r.effects}).sides[side][0].label,/Prise mutuelle.*3 t/);}
 r=run(r.player,r.enemy,'light',r.effects,2,'light');assert.equal(r.player.hp,300);assert.equal(r.enemy.hp,150);
 r=run(r.player,r.enemy,'special',r.effects,3);assert.equal(r.player.hp,150);assert.equal(r.enemy.hp,0);assert.equal(r.result,'won');
 assert.deepEqual(r.effects.player.mutualGaining,dur(2,6));
});
test('both directions, actual HP lost after shield and protection, no recursive reflection',()=>{
 let r=run(h('ziyi'),h('epeiste'),'light',pair(),2,'light');assert.equal(r.player.hp,300);assert.equal(r.enemy.hp,300);
 let fx=pair();fx.enemy.mistClone={...dur(),hp:60,maxHp:60};
 r=run(h('ziyi'),h('epeiste'),'light',fx,2,'idle');assert.equal(r.player.hp,460);assert.equal(r.enemy.hp,460);assert.equal(r.effects.enemy.mistClone,null);
 r=run(h('ziyi'),h('epeiste'),'light',pair(),2,'defend');assert.equal(r.player.hp,450);assert.equal(r.enemy.hp,450);
 r=run(h('ziyi',20),h('epeiste',30),'light',pair(),2);assert.equal(r.player.hp,0);assert.equal(r.enemy.hp,0);assert.equal(r.result,'lost');
 r=run(h('ziyi'),h('epeiste',30),'light',pair(),2);assert.equal(r.player.hp,470);assert.equal(r.enemy.hp,0);
});
test('recast refreshes without stacking, expires, and shared status is normalized',()=>{
 let r=run(h('ziyi',1000),h('epeiste',1000),'special',pair(),2);assert.equal(r.player.hp,850);assert.equal(r.enemy.hp,850);assert.deepEqual(r.effects.player.mutualGaining,dur(2,5));
 r=run(r.player,r.enemy,'idle',r.effects,5);assert.equal(r.effects.player.mutualGaining,null);assert.equal(r.effects.enemy.mutualGaining,null);
 assert.equal(C.normalizeEffects({player:{mutualGaining:dur()}}).player.mutualGaining,null);
});
test('Detox, Coupe-faim, Restoration break both links and immunities prevent application',()=>{
 for(const id of ['exorciste','ursula','na_eun'])for(const flip of [false,true]){
   const r=flip?run(h('ziyi'),h(id),'idle',pair(),2,'special'):run(h(id),h('ziyi'),'special',pair(),2);
   assert.equal(r.effects.player.mutualGaining,null,id);assert.equal(r.effects.enemy.mutualGaining,null,id);
 }
 assert.equal(run(h('ziyi'),h('exorciste'),'special',{},1,'special').effects.player.mutualGaining,null);
 assert.equal(run(h('ziyi'),h('epeiste'),'special',{player:{buffBlock:dur(1,4)}}).effects.enemy.mutualGaining,null);
});
test('poison, Oursin, recoil and damage converted from healing share once, ordinary healing stays healing',()=>{
 let fx=pair();fx.enemy.poison=dur();
 let r=run(h('ziyi'),h('epeiste'),'idle',fx,2);assert.equal(r.player.hp,450);assert.equal(r.enemy.hp,450);
 fx=pair();fx.player.bloodCurse=dur();
 r=run(h('ziyi'),h('epeiste'),'light',fx,2);assert.equal(r.player.hp,300);assert.equal(r.enemy.hp,300);
 r=run(h('sabrina',750),h('epeiste',750),'special',pair(),2);assert.equal(r.player.hp,585);assert.equal(r.enemy.hp,585);
 r=run(h('pretresse'),h('epeiste'),'special',pair(),2);assert.equal(r.player.hp,900);assert.equal(r.enemy.hp,500);
 fx=pair();fx.player.inversion=fx.enemy.inversion=dur();
 r=run(h('pretresse'),h('epeiste'),'special',fx,2);assert.equal(r.player.hp,100);assert.equal(r.enemy.hp,100);
 fx.enemy.restoration={...dur(),nextTickAt:1,carry:0};
 const p=h('ziyi'),e=h('epeiste');C.tickTimedEffects(fx,p,e,1000,2);assert.equal(p.hp,490);assert.equal(e.hp,490);
});
test('free relay keeps linked state active, never on reserve; failed capture still shares damage',()=>{
 const d={activeWaifuId:'a',waifus:[{id:'a',...h('ziyi')},{id:'b',...h('epeiste')}],tower:{combat:{turn:1,usedHeroIds:['a'],reserveEffects:[],effects:C.normalizeEffects(JSON.parse(JSON.stringify(pair())))},event:{state:'fighting',enemy:h('ziyi')}}};
 R.switchTo(d,'b',()=>true);assert.deepEqual(d.tower.combat.effects.player.mutualGaining,dur());assert.deepEqual(d.tower.combat.effects.enemy.mutualGaining,dur());assert.equal(R.reserveEffect(d,'a').mutualGaining,null);
 const cap=window.BellymonCapture.attempt(h('ziyi'),h('epeiste'),{},()=>.99,{turn:2,effects:pair(),enemyAction:'light'});
 assert.equal(cap.success,false);assert.equal(cap.player.hp,400);assert.equal(cap.enemy.hp,400);
});
test('enemy Ziyi can cast and AUTO prioritizes the link without making it mandatory',()=>{
 const r=run(h('epeiste'),h('ziyi'),'idle',{},1,'special');assert.equal(r.player.hp,350);assert.equal(r.enemy.hp,500);assert.deepEqual(r.effects.enemy.mutualGaining,dur());
 assert.equal(C.chooseEnemyAction(100,()=>.5,h('ziyi'),1,{}),'special');
 assert.equal(window.BellymonAuto.chooseAction(h('ziyi',700),h('epeiste',500),1,{},()=>.5),'special');
});
test('mirror reflects once as its own damage event; missed and absorbed attacks do not transfer HP',()=>{
 let fx=pair();fx.enemy.mirror=dur();
 let r=run(h('ziyi'),h('epeiste'),'light',fx,2,'idle');assert.equal(r.player.hp,360);assert.equal(r.enemy.hp,360);
 fx=pair();fx.enemy.mistClone={...dur(),hp:200,maxHp:200};
 r=run(h('ziyi'),h('epeiste'),'light',fx,2);assert.equal(r.player.hp,500);assert.equal(r.enemy.hp,500);
 r=run(h('ziyi'),h('epeiste',500,100,60),'light',pair(),2,'idle',()=>0);assert.equal(r.player.hp,500);assert.equal(r.enemy.hp,500);
});
