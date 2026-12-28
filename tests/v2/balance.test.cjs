const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../../v2/js/evolution.js');
const p=window.BellymonEvolution;
const classes={
 griffeuse:[12,18,6,66],epeiste:[18,6,12,72],occultiste:[18,6,12,60],
 bagarreuse:[12,6,18,96],pretresse:[12,12,12,78],archere_arcanique:[18,6,12,60]
};
test('mage and witch share warrior stat growth but retain their own HP',()=>{
 for(const [id,[force,rapidite,constitution,maxHp]] of Object.entries(classes)){
  assert.deepEqual(p.characterStats(id,1),{stats:{force,rapidite,constitution},maxHp});
 }
 for(let level=1;level<=100;level++){
  const warrior=p.characterStats('epeiste',level);
  for(const id of ['occultiste','archere_arcanique','envouteuse','exorciste']){
   const actual=p.characterStats(id,level);
   assert.deepEqual(actual.stats,warrior.stats);
   assert.equal(actual.maxHp,Math.round(100*p.coefficientForLevel(level)));
  }
 }
});
test('legacy saves migrate only exact old stats, including enemies with tower bonuses',()=>{
 const mage={id:'a',classId:'archere_arcanique',level:1,xp:70,stats:{force:24,rapidite:6,constitution:6},maxHp:60,hp:20,energy:40};
 const witch={id:'b',classId:'occultiste',level:3,xp:100,stats:{force:10,rapidite:30,constitution:20},maxHp:100,hp:0,energy:30};
 const enemy={id:'c',classId:'envouteuse',level:100,stats:{force:214,rapidite:622,constitution:418},towerStatBonus:10,maxHp:2040,hp:100,energy:70};
 const invalid={...mage,id:'d',stats:{...mage.stats,force:999}};
 const unaffected={id:'e',classId:'epeiste',level:1,...p.characterStats('epeiste',1),hp:42};
 const slot={format:'belimon-v2-slot',data:{waifus:[mage,witch,invalid,unaffected],tower:{event:{type:'combat',enemy}}}};
 const prior=JSON.parse(JSON.stringify(slot));
 p.rebalanceLegacySlot(slot);
 assert.deepEqual(mage,{...prior.data.waifus[0],stats:{force:18,rapidite:6,constitution:12}});
 assert.deepEqual(witch,{...prior.data.waifus[1],stats:{force:30,rapidite:10,constitution:20}});
 assert.deepEqual(enemy,{...prior.data.tower.event.enemy,stats:{force:622,rapidite:214,constitution:418}});
 assert.deepEqual(invalid,prior.data.waifus[2]);
 assert.deepEqual(unaffected,prior.data.waifus[3]);
 const migrated=JSON.stringify(slot);
 p.rebalanceLegacySlot(slot);
 assert.equal(JSON.stringify(slot),migrated);
 p.rebalanceLegacySlot(null);
 p.rebalanceLegacySlot({format:'other',data:{waifus:[mage]}});
});
