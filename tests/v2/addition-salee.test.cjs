const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay;
const h=(classId,hp=10000,force=100,rapidite=0,constitution=0)=>({classId,hp,maxHp:10000,energy:100,stats:{force,rapidite,constitution}});
const run=(p,e,a='special',fx={},t=1,ea='idle',rng=()=>.4)=>C.resolveTurn(p,e,a,{},rng,{turn:t,effects:fx,enemyAction:ea});
const buff=(percent=20,startTurn=1,expiresTurn=4,link='1:player')=>({percent,startTurn,expiresTurn,link,nextTickAt:0});
const gain=(startTurn=1,expiresTurn=4,link='1:player')=>({startTurn,expiresTurn,link});
const pair=(percent=20)=>({player:{billGain:gain()},enemy:{billBoost:buff(percent)}});
test('Addition salée 1.5 strike costs 5 EN; linked target and source start at zero and tick 2% per second, cap 50%',()=>{
 assert.deepEqual(E.characterStats('yuna',1),E.characterStats('pretresse',1));
 let r=run(h('yuna'),h('epeiste'));assert.equal(r.enemy.hp,9850);assert.equal(r.player.energy,95);
 assert.equal(r.effects.enemy.billBoost.percent,0);
 assert.equal(r.effects.player.billGain.link,r.effects.enemy.billBoost.link);
 let fx=C.tickTimedEffects(r.effects,r.player,r.enemy,1000,2).effects;
 for(let i=2;i<=30;i++)fx=C.tickTimedEffects(fx,r.player,r.enemy,i*1000,2).effects;
 assert.equal(fx.enemy.billBoost.percent,50);
 assert.equal(C.billDamageBonus(fx.player,fx.enemy,2),1);
 assert.deepEqual(C.combatStats(h('epeiste',10000,100,20,40),{},C.penaltyFor(fx.enemy,2)),{force:150,rapidite:30,constitution:60});
});
test('all attacks receive twice the mark percent, not twice the bonus or unlinked allies',()=>{
 for(const [a,base] of [['light',100],['heavy',150],['special',150]]){
  const r=run(h('yuna'),h('epeiste'),a,pair(50),2);assert.equal(r.details.player.damage,base*2);
 }
 let r=run(h('yuna'),h('epeiste'),'light',pair(20),2);assert.equal(r.details.player.damage,140);
 r=run(h('epeiste'),h('epeiste'),'light',{enemy:{billBoost:buff()}},2);assert.equal(r.details.player.damage,100);
});
test('recast refreshes, preserves progress and timer, no stacking; expiry removes both effects',()=>{
 const fx=pair(30);fx.enemy.billBoost.nextTickAt=1234;
 let r=run(h('yuna'),h('epeiste'),'special',fx,2);
 assert.equal(r.enemy.hp,9760);assert.equal(r.effects.enemy.billBoost.percent,30);
 assert.equal(r.effects.enemy.billBoost.nextTickAt,1234);assert.equal(r.effects.enemy.billBoost.expiresTurn,5);
 assert.equal(r.effects.player.billGain.expiresTurn,5);
 r=run(r.player,r.enemy,'idle',r.effects,5);assert.equal(r.effects.enemy.billBoost,null);assert.equal(r.effects.player.billGain,null);
});
test('Coupe-faim removes the paired bonuses and prevents application; Detox does not strip a beneficial stat bonus',()=>{
 let fx={player:{billGain:gain()},enemy:{billBoost:buff(50)}};
 let r=run(h('ursula'),h('epeiste'),'special',fx,2);assert.equal(r.effects.enemy.billBoost,null);assert.equal(r.effects.player.billGain,null);
 r=run(h('yuna'),h('ursula'),'idle',fx,2,'special');assert.equal(r.effects.player.billGain,null);assert.equal(r.effects.enemy.billBoost,null);
 r=run(h('yuna'),h('epeiste'),'special',{enemy:{buffBlock:{startTurn:1,expiresTurn:4}}},2);assert.equal(r.effects.enemy.billBoost,null);
 r=run(h('yuna'),h('exorciste'),'special',{},1,'special');assert.ok(r.effects.enemy.billBoost);
});
test('link follows original owners across relay, no boost for replacement; resume on switching back and remove orphan after dispel',()=>{
 const d={activeWaifuId:'a',waifus:[{id:'a',...h('yuna')},{id:'b',...h('epeiste')}],tower:{combat:{turn:1,usedHeroIds:['a'],reserveEffects:[],effects:C.normalizeEffects(pair(20))},event:{state:'fighting',enemy:h('epeiste')}}};
 R.switchTo(d,'b',()=>true);assert.equal(d.tower.combat.effects.player.billGain,null);
 assert.equal(R.reserveEffect(d,'a').billGain.link,'1:player');
 let r=run(d.waifus[1],d.tower.event.enemy,'light',d.tower.combat.effects,2);assert.equal(r.details.player.damage,100);
 R.switchTo(d,'a',()=>true);assert.equal(C.billDamageBonus(d.tower.combat.effects.player,d.tower.combat.effects.enemy,2),.4);
 d.tower.combat.effects.enemy.billBoost=null;R.finishTurn(d,2);assert.equal(d.tower.combat.effects.player.billGain,null);
});
test('HUD shows both linked bonuses, both sides and real percentage',()=>{
 const d=UI.describe({turn:1,effects:pair(20)});
 assert.match(d.sides.player[0].label,/Addition salée.*40 %/);
 assert.match(d.sides.enemy[0].label,/Addition salée.*20 %/);
});
