const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../../v2/js/evolution.js');
require('../../v2/js/shop.js');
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
 const draws=[.9,.49,.9,.1,.4];const r=R.chestReward(()=>draws.shift(),3);
 assert.deepEqual(r,{food:{small:0,large:6},bonus:'rapidite'});
 const d=fixture();R.grant(d,r);assert.equal(d.food.large,48);assert.equal(d.bonuses.rapidite,8);
 assert.deepEqual(R.combatReward(1),{food:{small:2,large:0},bonus:null});
 assert.throws(()=>R.combatReward(10,0));assert.throws(()=>R.chestReward(()=>.1,1.5));
});
require('../../v2/js/renaissance.js');

test('chest exclusive loot branches, independent bonus and no potion multiplier',()=>{
 const draw=(values,m=1)=>{let calls=0;const r=R.chestReward(()=>{assert.ok(calls<values.length,'unexpected draw');return values[calls++];},m);assert.equal(calls,values.length);return r;};
 assert.deepEqual(draw([.599999,0,.25]),{food:{small:2,large:0},bonus:null});
 assert.deepEqual(draw([0,.999999,.249999,.999999],2),{food:{small:8,large:0},bonus:'constitution'});
 assert.deepEqual(draw([.6,.499999,0,.25],3),{food:{small:0,large:3},bonus:null});
 assert.deepEqual(draw([.999999,0,.999999,.249999,.4],3),{food:{small:0,large:6},bonus:'rapidite'});
 assert.deepEqual(draw([.6,.5,0,.25],9),{food:{small:0,large:0},bonus:null,potion:1});
 assert.deepEqual(draw([.999999,.999999,.999999,.249999,0],9),{food:{small:0,large:0},bonus:'force',potion:2});
});
test('potion reward grants exactly once per invocation, accepts legacy shapes and missing potion inventory, rejects malformed or overflowing grants before mutation',()=>{
 const r={food:{small:0,large:0},bonus:'force',potion:2};
 const d=fixture();delete d.potions;
 assert.ok(R.isReward(r)); R.grant(d,r);
 assert.deepEqual(d.potions,{petite:2,grande:0,supreme:0});assert.deepEqual(d.food,{small:123,large:42});assert.equal(d.bonuses.force,5);
 const old={food:{small:4,large:0},bonus:null};assert.ok(R.isReward(old));R.grant(d,old);assert.equal(d.food.small,127);assert.equal(d.potions.petite,2);
 for(const invalid of [{...r,potion:0},{...r,potion:3},{...r,potion:1.5},{...r,potion:null},{...r,food:{small:1,large:0}}]){
  assert.equal(R.isReward(invalid),false);const before=structuredClone(d);assert.throws(()=>R.grant(d,invalid));assert.deepEqual(d,before);
 }
 d.potions.petite=Number.MAX_SAFE_INTEGER;let before=structuredClone(d);assert.throws(()=>R.grant(d,r));assert.deepEqual(d,before);
 delete d.potions;d.bonuses.force=Number.MAX_SAFE_INTEGER;before=structuredClone(d);assert.throws(()=>R.grant(d,r));assert.deepEqual(d,before);
});
