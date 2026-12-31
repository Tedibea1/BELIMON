const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../../v2/js/evolution.js');
require('../../v2/js/rewards.js');
const E=window.BellymonEvolution, R=window.BellymonRewards;
function fixture(){
 const hero=(id,classId,level)=>({id,classId,nickname:'Nom '+id,level,xp:55,...E.characterStats(classId,level),hp:0,energy:12,injuredUntil:123});
 return {profile:{pseudo:'Test'},waifus:[hero('a','griffeuse',20),hero('b','bagarreuse',10)],activeWaifuId:'b',food:{small:123,large:42},potions:{petite:5,grande:1,supreme:2},bonuses:{force:4,rapidite:7,constitution:3},hospital:{slots:[{heroId:'a',readyAt:123}]},autoCombat:true,
 tower:{floor:20,record:80,room:'rest',event:null,combat:null,activeTraps:[{type:'test'}],history:['old']}};
}
test('legacy saves count as zero, current floor alone qualifies; block active rooms and invalid counts',()=>{
 const P=window.BellymonRenaissance;assert.ok(P,'renaissance module present');
 const d=fixture();assert.equal(P.count(d),0);assert.equal(P.requiredFloor(d),20);assert.equal(P.multiplier(d),1);assert.equal(P.eligible(d),true);
 d.tower.floor=19;assert.equal(P.eligible(d),false);assert.throws(()=>P.apply(d));
 d.tower.floor=20;d.tower.room='event';d.tower.event={state:'fighting'};assert.equal(P.eligible(d),false);assert.throws(()=>P.apply(d));
 assert.equal(P.validCount(-1),false);assert.equal(P.validCount(1.5),false);assert.equal(P.validCount(null),false);assert.equal(P.validCount(undefined),true);
});
test('successful reset preserves identities, potions, bonus, profile; clears food, tower, hospital and AUTO; next threshold 40 then 60',()=>{
 const P=window.BellymonRenaissance;assert.ok(P);
 const d=fixture(), before=structuredClone(d);
 P.apply(d);
 assert.equal(P.count(d),1);assert.equal(P.multiplier(d),2);assert.equal(P.requiredFloor(d),40);assert.deepEqual(d.food,{small:0,large:0});
 assert.deepEqual(d.potions,before.potions);assert.deepEqual(d.bonuses,before.bonuses);assert.deepEqual(d.profile,before.profile);assert.equal(d.activeWaifuId,'b');
 for(const [i,h] of d.waifus.entries()){
  assert.equal(h.id,before.waifus[i].id);assert.equal(h.nickname,before.waifus[i].nickname);assert.equal(h.classId,before.waifus[i].classId);
  assert.equal(h.level,1);assert.equal(h.xp,0);assert.deepEqual(h.stats,E.characterStats(h.classId,1).stats);assert.equal(h.hp,h.maxHp);assert.equal(h.maxHp,E.characterStats(h.classId,1).maxHp);assert.equal(h.energy,100);assert.equal(h.injuredUntil,0);
 }
 assert.equal(d.autoCombat,false);assert.deepEqual(d.hospital,{slots:[]});
 assert.equal(d.tower.floor,1);assert.equal(d.tower.record,1);assert.equal(d.tower.room,'rest');assert.equal(d.tower.event,null);assert.equal(d.tower.combat,null);assert.deepEqual(d.tower.activeTraps,[]);assert.ok(!d.tower.history.includes('old'));
 assert.throws(()=>P.apply(d));d.tower.floor=39;assert.throws(()=>P.apply(d));d.tower.floor=40;P.apply(d);assert.equal(P.requiredFloor(d),60);assert.equal(P.multiplier(d),3);
});
test('multiplied combat and chest food is recorded directly, only one bonus point awarded',()=>{
 assert.deepEqual(R.combatReward(10,2),{food:{small:40,large:0},bonus:null});
 assert.deepEqual(R.chestReward(()=>.1,3),{food:{small:6,large:0},bonus:'force'});
 const draws=[.9,.9,.1,.4];const r=R.chestReward(()=>draws.shift(),3);
 assert.deepEqual(r,{food:{small:0,large:6},bonus:'rapidite'});
 const d=fixture();R.grant(d,r);assert.equal(d.food.large,48);assert.equal(d.bonuses.rapidite,8);
 assert.deepEqual(R.combatReward(1),{food:{small:2,large:0},bonus:null});
 assert.throws(()=>R.combatReward(10,0));assert.throws(()=>R.chestReward(()=>.1,1.5));
});
require('../../v2/js/renaissance.js');
