const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','relay'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,R=window.BellymonRelay;
const hero=(id,classId='epeiste',hp=100)=>({id,classId,hp,maxHp:100,energy:100,stats:{force:30,rapidite:0,constitution:0},injuredUntil:0});
const fixture=()=>({activeWaifuId:'a',waifus:[hero('a','na_eun'),hero('b','rina'),hero('c'),hero('d')],tower:{event:{state:'fighting',enemy:hero('enemy')},combat:{turn:0,usedHeroIds:['a'],knockedOutIds:[],effects:C.normalizeEffects()}}});
const available=(h,t)=>h.hp>0&&!h.injuredUntil&&!t.combat.knockedOutIds.includes(h.id);
const switchTo=(d,id)=>R.switchTo(d,id,available,3);
test('three distinct participants: return to living reserves even at quota, never fourth or KO',()=>{
 const d=fixture();assert.deepEqual(R.availableReserves(d,available,3).map(h=>h.id),['b','c','d']);
 switchTo(d,'b');switchTo(d,'c');assert.deepEqual(R.participants(d),['a','b','c']);
 assert.deepEqual(R.availableReserves(d,available,3).map(h=>h.id),['a','b']);assert.throws(()=>switchTo(d,'d'));
 d.waifus[1].hp=0;d.tower.combat.knockedOutIds.push('b');assert.throws(()=>switchTo(d,'b'));
 switchTo(d,'a');assert.deepEqual(R.participants(d),['a','b','c']);
});
test('voluntary switches alone consume no turn or energy and the incoming fighter can act normally',()=>{
 const d=fixture(),old=d.waifus[0],next=d.waifus[1];old.hp=55;old.energy=25;
 switchTo(d,'b');switchTo(d,'c');switchTo(d,'a');switchTo(d,'b');const c=d.tower.combat;
 assert.equal(c.turn,0);assert.equal(old.hp,55);assert.equal(old.energy,25);assert.equal(next.hp,100);assert.equal(next.energy,100);assert.equal(d.tower.event.enemy.hp,100);
 const out=C.resolveTurn(next,d.tower.event.enemy,'light',{},()=>.99,{turn:1,effects:c.effects,enemyAction:'light'});
 assert.ok(out.player.hp<100);assert.equal(out.player.energy,98);assert.ok(out.enemy.hp<100);
 assert.equal(old.hp,55);assert.equal(old.energy,25);
});
test('effects stay on their owners, timed buffs/maluses advance for reserves, pause/reload and expiry',()=>{
 const d=fixture(),c=d.tower.combat,old=d.waifus[0];old.hp=40;
 c.effects.player.ruptureMark=true;c.effects.player.siphon={expiresTurn:4,nextTickAt:0};c.effects.player.curse={expiresTurn:5,percent:0,nextTickAt:0};
 c.effects.player.restoration={startTurn:1,expiresTurn:3,nextTickAt:0,carry:0};
 c.effects.enemy.mirror={startTurn:1,expiresTurn:5};
 switchTo(d,'b');assert.equal(c.effects.player.ruptureMark,false);assert.ok(c.effects.enemy.mirror);
 assert.equal(R.reserveEffect(d,'a').ruptureMark,true);R.tickAll(d,1000,1,1000);R.tickAll(d,2000,1,1000);
 assert.equal(old.energy,97);assert.equal(old.hp,41);assert.equal(R.reserveEffect(d,'a').curse.percent,2);
 R.resetTimers(d);R.tickAll(d,50000,1,1000);assert.equal(old.energy,97);
 const saved=JSON.parse(JSON.stringify(d));assert.ok(R.validReserveEffects(saved));assert.equal(R.reserveEffect(saved,'a').ruptureMark,true);
 R.finishTurn(d,3);assert.equal(R.reserveEffect(d,'a').restoration,null);
 R.finishTurn(d,5);assert.equal(R.reserveEffect(d,'a').siphon,null);assert.equal(R.reserveEffect(d,'a').curse,null);
 switchTo(d,'a');assert.equal(c.effects.player.ruptureMark,true);assert.equal(old.hp,41);assert.ok(c.effects.enemy.mirror);assert.equal(R.reserveEffect(d,'a'),null);
});
test('linked power steal follows the right owner and Purification dispels it even when the owner is in reserve',()=>{
 const d=fixture(),c=d.tower.combat;
 c.effects.player.powerGain={startTurn:1,expiresTurn:3,amount:6,link:'1:player'};
 c.effects.enemy.powerLoss={startTurn:1,expiresTurn:3,amount:6,link:'1:player'};
 switchTo(d,'b');assert.equal(R.reserveEffect(d,'a').powerGain.amount,6);
 c.effects.enemy.powerLoss=null;R.finishTurn(d,1);assert.equal(R.reserveEffect(d,'a').powerGain,null);
});
test('legacy saves without reserve effects remain valid; malformed reserve entries rejected',()=>{
 const d=fixture();delete d.tower.combat.usedHeroIds;assert.ok(R.validReserveEffects(d));assert.deepEqual(R.participants(d),['a']);switchTo(d,'b');
 assert.ok(R.validReserveEffects(d));d.tower.combat.reserveEffects.push({heroId:'d',effect:C.emptyEffect()});assert.equal(R.validReserveEffects(d),false);
});
test('power steal tagged by caster survives a switch; enemy Purification disperses only its linked reserve gain',()=>{
 const d=fixture(),c=d.tower.combat;d.waifus[0].classId='envouteuse';d.tower.event.enemy.classId='exorciste';
 let out=C.resolveTurn(d.waifus[0],d.tower.event.enemy,'special',{},()=>.99,{turn:1,effects:c.effects,enemyAction:'idle'});
 c.effects=out.effects;c.turn=1;assert.equal(c.effects.player.powerGain.link,c.effects.enemy.powerLoss.link);
 switchTo(d,'b');
 out=C.resolveTurn(d.waifus[1],out.enemy,'idle',{},()=>.99,{turn:2,effects:c.effects,enemyAction:'special'});
 c.effects=out.effects;c.turn=2;R.finishTurn(d,2);
 assert.equal(R.reserveEffect(d,'a').powerGain,null);assert.equal(c.effects.enemy.powerLoss,null);
});
