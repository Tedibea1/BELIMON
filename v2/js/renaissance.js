/* BELIMON V2 — Renaissance : règles pures, sans DOM ni stockage. */
(() => {
  'use strict';
  // Guarantees safe threshold and per-reward arithmetic, even for imported saves.
  const MAX_COUNT=Math.floor(Number.MAX_SAFE_INTEGER/200)-2;
  const validCount=value=>value===undefined||(Number.isSafeInteger(value)&&value>=0&&value<=MAX_COUNT);
  function count(data){
    const value=data?.renaissances;
    if(!validCount(value))throw Error('Nombre de renaissances invalide.');
    return value===undefined?0:value;
  }
  const requiredFloor=data=>20*(count(data)+1);
  const multiplier=data=>count(data)+1;
  function eligible(data){
    return !!data?.tower && count(data)<MAX_COUNT &&
      Number.isSafeInteger(data.tower.floor)&&data.tower.floor>=requiredFloor(data) &&
      (data.tower.room===undefined||data.tower.room==='rest') && data.tower.event==null && data.tower.combat==null;
  }
  function apply(data){
    if(!eligible(data))throw Error('Renaissance indisponible.');
    const next=count(data)+1;
    // Calculate all level-one stats before any mutation.
    const heroes=data.waifus.map(hero=>{
      const {stats,maxHp}=window.BellymonEvolution.characterStats(hero.classId,1);
      return {...hero,level:1,xp:0,stats,maxHp,hp:maxHp,energy:100,injuredUntil:0};
    });
    data.renaissances=next;data.waifus=heroes;
    data.food={small:0,large:0};
    data.hospital={slots:[]};
    data.autoCombat=false;
    data.tower={floor:1,record:1,room:'rest',event:null,combat:null,activeTraps:[],
      history:[`Renaissance ${next} : retour à l’étage 1.`]};
    return next;
  }
  window.BellymonRenaissance=Object.freeze({validCount,count,requiredFloor,multiplier,eligible,apply});
})();
