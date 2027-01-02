/* BELIMON V2 — Relais volontaire. Les effets suivent leur propriétaire. */
(() => {
  'use strict';
  const C=window.TDWCombat;
  const timerFields=['siphon','curse','restoration','billBoost'];
  const normalizeOne=effect=>C.normalizeEffects({player:effect}).player;
  function participants(data){
    const c=data?.tower?.combat;
    if(!c)return [];
    const ids=Array.isArray(c.usedHeroIds)&&c.usedHeroIds.length?[...c.usedHeroIds]
      :Array.isArray(c.knockedOutIds)?[...c.knockedOutIds]:[];
    if(data.activeWaifuId&&!ids.includes(data.activeWaifuId))ids.push(data.activeWaifuId);
    return [...new Set(ids)];
  }
  function availableReserves(data,eligible,max=3){
    const engaged=['fighting','awaiting_switch'].includes(data.tower.event?.state);
    const used=engaged?participants(data):[];
    return data.waifus.filter(h=>h.id!==data.activeWaifuId&&eligible(h,data.tower)&&
      (!engaged||used.includes(h.id)||used.length<max));
  }
  function entries(data){return Array.isArray(data.tower.combat?.reserveEffects)?data.tower.combat.reserveEffects:[];}
  function reserveEffect(data,id){return entries(data).find(x=>x.heroId===id)?.effect||null;}
  function validReserveEffects(data,max=3){
    const c=data.tower?.combat;
    if(c?.reserveEffects===undefined)return true;
    const es=c.reserveEffects,used=participants(data);
    return Array.isArray(es)&&es.length<=max-1&&new Set(es.map(x=>x?.heroId)).size===es.length&&
      es.every(x=>x&&typeof x.heroId==='string'&&x.heroId!==data.activeWaifuId&&used.includes(x.heroId)&&
        data.waifus.some(h=>h.id===x.heroId)&&x.effect&&typeof x.effect==='object'&&!Array.isArray(x.effect));
  }
  // Old saves have untagged paired force transfers. Tag matching pairs before
  // separating owners so a later dispel still removes the correct counterpart.
  function linkLegacyPair(effects){
    for(const side of ['player','enemy']){
      const other=side==='player'?'enemy':'player',gain=effects[side].powerGain,loss=effects[other].powerLoss;
      if(gain&&loss&&!gain.link&&!loss.link&&gain.amount===loss.amount&&gain.startTurn===loss.startTurn&&gain.expiresTurn===loss.expiresTurn){
        gain.link=loss.link='legacy:'+side+':'+gain.startTurn;
      }
    }
  }
  function switchTo(data,id,eligible,max=3){
    if(!['fighting','awaiting_switch'].includes(data.tower.event?.state)||!availableReserves(data,eligible,max).some(h=>h.id===id))
      throw Error('Relais impossible : combattante indisponible ou quota atteint.');
    const c=data.tower.combat,used=participants(data),old=data.activeWaifuId;
    c.effects=C.normalizeEffects(c.effects,c.turn+1);linkLegacyPair(c.effects);
    const reserves=entries(data).filter(x=>x.heroId!==id&&x.heroId!==old);
    const incoming=reserveEffect(data,id);
    // Les liens communs au duel restent sur les deux combattantes actives.
    const shared={};
    for(const id of ['inversion','mutualGaining']){
      shared[id]=c.effects.player[id];
      c.effects.player[id]=null;
    }
    reserves.push({heroId:old,effect:c.effects.player});
    c.reserveEffects=reserves;
    c.effects.player=normalizeOne(incoming);
    for(const id of ['inversion','mutualGaining'])c.effects.player[id]=shared[id]?{...shared[id]}:null;
    c.usedHeroIds=used.includes(id)?used:[...used,id];
    data.activeWaifuId=id;
    data.tower.event.state='fighting';
  }
  function allEffects(data){
    const c=data.tower.combat;
    return c?[c.effects?.player,c.effects?.enemy,...entries(data).map(x=>x.effect)].filter(Boolean):[];
  }
  function reconcilePower(data){
    const effects=allEffects(data);
    for(const e of effects){
      for(const [field,opposite] of [['powerGain','powerLoss'],['powerLoss','powerGain'],['billGain','billBoost'],['billBoost','billGain']]){
        const v=e[field];
        if(v?.link&&!effects.some(other=>other!==e&&other[opposite]?.link===v.link))e[field]=null;
      }
    }
  }
  function finishTurn(data,turn,tick=true){
    const poisonEvents=[];
    for(const entry of entries(data)){
      const fx={player:normalizeOne(entry.effect),enemy:C.emptyEffect()};
      const hero=data.waifus.find(h=>h.id===entry.heroId);
      const damage=tick&&hero?C.tickPoison(hero,fx.player,turn):0;
      if(damage)poisonEvents.push({heroId:entry.heroId,damage,ko:hero.hp===0});
      C.expireEffects(fx,turn);
      entry.effect=fx.player;
    }
    reconcilePower(data);
    return poisonEvents;
  }
  function resetTimers(data){
    for(const effect of allEffects(data))for(const field of timerFields)if(effect[field])effect[field].nextTickAt=0;
  }
  function timedTickDue(data,now){
    const c=data.tower.combat;
    if(C.timedTickDue(C.normalizeEffects(c.effects,c.turn+1),now))return true;
    return entries(data).some(x=>data.waifus.some(h=>h.id===x.heroId&&h.hp>0)&&C.timedTickDue({player:x.effect},now));
  }
  function tickAll(data,now,turn,interval){
    const c=data.tower.combat,hero=data.waifus.find(h=>h.id===data.activeWaifuId);
    const tick=C.tickTimedEffects(c.effects,hero,data.tower.event.enemy,now,turn,interval);
    c.effects=tick.effects;
    for(const entry of entries(data)){
      const reserve=data.waifus.find(h=>h.id===entry.heroId);
      if(!reserve||reserve.hp<=0)continue;
      entry.effect=C.tickTimedEffects({player:entry.effect},reserve,{hp:0,maxHp:1,energy:0},now,turn,interval).effects.player;
    }
    return tick.changes;
  }
  window.BellymonRelay=Object.freeze({participants,availableReserves,switchTo,validReserveEffects,reserveEffect,finishTurn,resetTimers,timedTickDue,tickAll});
})();
