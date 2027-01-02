/* BELIMON 2.0 — Tour, niveaux, XP, six archétypes et sauvegardes indépendantes. */
(() => {
  'use strict';

  // Identifiant technique historique conservé pour charger les anciennes parties V1–V4.
  const FORMAT = 'belimon-v2-slot';
  const COMBAT = window.TDWCombat;
  const RELAY = window.BellymonRelay;
  const REWARDS = window.BellymonRewards;
  const RENAISSANCE = window.BellymonRenaissance;
  const CAPTURE = window.BellymonCapture;
  const EVOLUTION = window.BellymonEvolution;
  const CAST = window.BellymonCast;
  const BONUSES = window.BellymonBonuses;
  const TRAPS = window.BellymonTraps;
  const AUTO = window.BellymonAuto;
  const COMBAT_UI = window.BellymonCombatUI;
  const AUDIO = window.BellymonAudio;
  const MOTION = window.BellymonMotion;
  const HOSPITAL = window.BellymonHospital;
  const SALE = window.BellymonWaifuSale;
  const SHOP = window.BellymonShop;
  const SHORTCUTS = window.BellymonShortcuts;
  if(!COMBAT||!RELAY)throw Error('Le moteur de combat est introuvable.');
  if(!SALE)throw Error('Le module de vente de waifus est introuvable.');
  if(!REWARDS)throw Error('Le module de butin V5 est introuvable.');
  if(!RENAISSANCE)throw Error('Le module Renaissance est introuvable.');
  if(!CAPTURE)throw Error('Le module de capture V6 est introuvable.');
  if(!EVOLUTION)throw Error('Le module de progression V2 est introuvable.');
  if(!CAST)throw Error('Le module des personnages V2 est introuvable.');
  if(!BONUSES)throw Error('Le module de bonus V8 est introuvable.');
  if(!TRAPS)throw Error('Le module de pièges V9 est introuvable.');
  if(!AUTO)throw Error('Le module de combat AUTO V10 est introuvable.');
  if(!COMBAT_UI)throw Error('Le module d’affichage V12 est introuvable.');
  if(!AUDIO)throw Error('Le module audio V12.0.7 est introuvable.');
  if(!HOSPITAL)throw Error('Le module Hôpital V12.0.18 est introuvable.');
  if(!SHOP)throw Error('Le module Boutique V13 est introuvable.');
  if(!SHORTCUTS)throw Error('Le module Ascenseur V14.4 est introuvable.');
  if(!window.BellymonGuide)throw Error('Le Guide V15.5 est introuvable.');
  const STORE_NAME = 'slots';
  const DB_NAME = 'belimon_v2_saves';
  const LOCAL_PREFIX = 'belimon_v2_slot_';
  const TOMBSTONE_KEY = 'belimon_v2_deleted_slot_ids';
  const ARCHIVE_FORMAT = 'belimon-v2-archive';
  const MAX_LEVEL = EVOLUTION.MAX_LEVEL;
  const EVENT_ANNOUNCEMENT_MS = 1800; // Disparition automatique, sans aucune interaction.
  const TURN_SECONDS = 15;
  const ENEMY_DECISION_MIN_MS = 1100; // L'IA réfléchit PENDANT le même tour que le joueur.
  const ENEMY_DECISION_SPAN_MS = 2000; // 1,1–3,1 s en manuel, toujours sous les 15 s.
  // Les délais sont calculés à partir de la vitesse choisie (×1, ×2, ×4).
  const autoSpeed=()=>AUTO.getSpeed();
  const autoIntervalMs=()=>Math.round(850/autoSpeed());
  const autoTowerIntervalMs=()=>Math.round(1450/autoSpeed());
  const autoRewardPauseMs=()=>Math.round(1800/autoSpeed());
  const autoEnemyMinMs=()=>Math.round(120/autoSpeed());
  const autoEnemySpanMs=()=>Math.round(260/autoSpeed());
  const MAX_COMBAT_WAIFUS = 3; // 1 titulaire + 2 remplaçantes, même avec une grande collection.
  const HERO_CLASSES = Object.freeze([
    { id:'epeiste', name:'Épéiste', role:'DPS', icon:'⚔️' },
    { id:'bagarreuse', name:'Bagarreuse', role:'Tank', icon:'🥊', starter:false },
    { id:'archere_arcanique', name:'Archère arcanique', role:'DPS', icon:'🏹' },
    { id:'occultiste', name:'Occultiste', role:'Soutien', icon:'🔮', starter:false },
    { id:'pretresse', name:'Prêtresse', role:'Healer', icon:'🌸', starter:false },
    { id:'griffeuse', name:'Griffeuse', role:'DPS', icon:'🐱' },
    { id:'vampire', name:'Vampire', role:'DPS / Survie', icon:'🧛', starter:false },
    { id:'spectre', name:'Spectre', role:'DPS / Esquive', icon:'👻', starter:false },
    { id:'nemesis', name:'Némésis', role:'Tank', icon:'🪞', starter:false },
    { id:'maudite', name:'Maudite', role:'Tank / Usure', icon:'🩸', starter:false },
    { id:'envouteuse', name:'Envoûteuse', role:'Polyvalente', icon:'🔮', starter:false },
    { id:'exorciste', name:'Exorciste', role:'Soutien', icon:'✨', starter:false },
    { id:'mei', name:'Mei', icon:'🔮', starter:false },
    { id:'na_eun', name:'Na-eun', icon:'🌿', starter:false },
    { id:'olivia', name:'Olivia', icon:'🗡️', starter:false },
    { id:'paloma', name:'Paloma', icon:'🩸', starter:false },
    { id:'quintina', name:'Quintina', icon:'🔥', starter:false },
    { id:'rina', name:'Rina', icon:'🌫️', starter:false },
    { id:'sabrina', name:'Sabrina', icon:'🔥', starter:false },
    { id:'tamara', name:'Tamara', icon:'🍔', starter:false },
    { id:'ursula', name:'Ursula', icon:'🚫', starter:false },
    { id:'valentina', name:'Valentina', icon:'🍽️', starter:false },
    { id:'wendy', name:'Wendy', icon:'🍹', starter:false },
    { id:'ziyi', name:'Ziyi', icon:'⚖️', starter:false },
    { id:'xia', name:'Xia', icon:'💥', starter:false },
    { id:'yuna', name:'Yuna', icon:'🧾', starter:false }
  ].map(item=>{const profile=EVOLUTION.profileFor(item.id);return Object.freeze({...item,name:CAST.nameFor(item.id,item.name),archetype:EVOLUTION.ARCHETYPES[item.id],role:profile.name,stats:profile.stats,hp:profile.hp});}));
  const classMap = new Map(HERO_CLASSES.map(item=>[item.id,item]));
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const portrait = CAST.portraitFor;
  const heroPortrait = hero => hero && classMap.has(hero.classId) ? portrait(hero.classId) : '';
  // Le nom personnalisé est un affichage uniquement : l'ID reste l'identité de sauvegarde.
  // Les doublons et les noms identiques sont parfaitement autorisés.
  const heroName = hero => hero?.nickname || classMap.get(hero?.classId)?.name || 'Waifu';
  const leveledHeroes = heroes => [...heroes].sort((a,b)=>b.level-a.level);
  let fallbackIdSequence=0;
  // Fallback robuste même si Math.random est figé ou deux ID naissent la même ms.
  const makeId = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID==='function')
    ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${(++fallbackIdSequence).toString(36)}-${Math.random().toString(36).slice(2,14)}`;
  const nowISO = () => new Date().toISOString();
  const safeText = s => String(s ?? '').replace(/\s+/g,' ').trim();
  const round = v => Math.round(v);
  const STATE = { storage: null, slots: new Map(), currentId: null, screen:'home', guideReturnScreen:'home', chosenClass:'epeiste', activeTab:'tour', commandMenu:'main', commandMenuKey:null, selectedHeroId:null, saleMode:false,saleSelection:new Set(), returnFocus:null, confirmAction:null, toastTimer:null,
    actionBusy:false, shopBusy:false, shopMode:'buy', enemyThinking:false, announcementTimer:null, announcementCallback:null, turnClock:null, liveTickBusy:false, liveTicker:null, healBusy:false, healTicker:null, selectedFoodType:'small',  feedBusy:false, autoNextAt:0, autoTowerNextAt:0, autoTowerBusy:false, autoRewardSeenAt:0, autoStallNotified:false, lastTurnIndicatorKey:null, lastCollectionSignature:null, lastBonusesSignature:null };

  function showToast(message){
    const el=$('toast');el.textContent=message;el.hidden=false;
    MOTION?.flash('toast','v16-toast-arrive',520);
    clearTimeout(STATE.toastTimer);STATE.toastTimer=setTimeout(()=>el.hidden=true,3400);
  }
  function showWarning(text){const el=$('storageWarning');el.textContent=text;el.hidden=false;}
  function clearWarning(){$('storageWarning').hidden=true;}
  function safeDate(iso){
    try {return new Date(iso).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});} catch(_){return 'Date inconnue';}
  }
  function n(value){return Number.isSafeInteger(value)&&value>=0;}

  // Contrôles ajoutés sans briser l'import des sauvegardes V1/V1.1.
  function validBaseStats(hero,bonus=0){
    if(!classMap.has(hero?.classId)||!EVOLUTION.validLevel(hero.level)||!n(bonus))return false;
    const expected=EVOLUTION.characterStats(hero.classId,hero.level);
    return hero.maxHp===expected.maxHp && ['force','rapidite','constitution'].every(key=>hero.stats?.[key]===expected.stats[key]+bonus);
  }
  function validTower(tower){
    if(!tower || !n(tower.floor) || tower.floor<1 || !n(tower.record) || tower.record<1) return false;
    if(tower.room!==undefined && !['rest','event'].includes(tower.room)) return false;
    // V1–V8 : activeTraps peut être absent ou vide.
    if(tower.activeTraps!==undefined && (!Array.isArray(tower.activeTraps) ||
      tower.activeTraps.some(entry=>!TRAPS.isEntry(entry))))return false;
    if(tower.event != null){
      const event=tower.event;
      if(typeof event!=='object'||Array.isArray(event)||!['combat','chest','trap'].includes(event.type)||
        !(event.type==='combat'?['pending','fighting','awaiting_switch','won','captured'].includes(event.state):['pending','opened'].includes(event.state))) return false;
      // V5 : butin éventuellement absent dans une sauvegarde V1–V4.
      if(event.reward!==undefined && (!REWARDS.isReward(event.reward)||(event.reward.potion!==undefined&&event.type!=='chest')))return false;
      if(event.rewardAcknowledged!==undefined && typeof event.rewardAcknowledged!=='boolean')return false;
      if(event.reward!==undefined && !(event.type==='combat'?event.state==='won':event.state==='opened'))return false;
      if(event.trapType!==undefined && (event.type!=='trap' || event.state!=='opened' || !Object.hasOwn(TRAPS.TYPES,event.trapType) ||
        typeof event.trapAcknowledged!=='boolean'))return false;
      if(event.state==='captured'){
        if(event.type!=='combat'||typeof event.capturedWaifuId!=='string'||!event.capturedWaifuId||
          typeof event.captureAcknowledged!=='boolean'||event.reward!==undefined)return false;
      }
      if(event.type==='combat'){
        if(event.captureAttempts!==undefined && (!n(event.captureAttempts)||event.captureAttempts>3))return false;
        const enemy=event.enemy;
        if(enemy?.towerStatBonus!==undefined && (!n(enemy.towerStatBonus)||enemy.towerStatBonus>1000000))return false;
        if(!enemy || !classMap.has(enemy.classId)||!EVOLUTION.validLevel(enemy.level)||
          ('rank' in enemy)||('morph' in enemy)||
          enemy.level!==EVOLUTION.enemyLevelForFloor(tower.floor)||
          (enemy.towerStatBonus??0)!==EVOLUTION.enemyTowerStatBonus(tower.floor)||
          !validBaseStats(enemy,enemy.towerStatBonus??0)||!n(enemy.maxHp)||!n(enemy.hp)||enemy.hp>enemy.maxHp||!n(enemy.energy)||enemy.energy>100) return false;
      }
      if(event.type==='combat' && event.state!=='pending'){
        const c=tower.combat;
        if(!c || !n(c.turn) || typeof c.lastMessage!=='string' || c.lastMessage.length>1800)return false;
        if(c.turnReport!==undefined && !COMBAT_UI.validTurnReport(c.turnReport,c.turn))return false;
        if(c.previousTurnReports!==undefined && !COMBAT_UI.validTurnHistory(c.previousTurnReports,c.turn))return false;
        if(['fighting','awaiting_switch'].includes(event.state) && (event.enemy.hp===0 || !event.enemy.maxHp))return false;
        if(c.knockedOutIds!==undefined && (!Array.isArray(c.knockedOutIds) || c.knockedOutIds.some(id=>typeof id!=='string')))return false;
        // Les anciennes parties n'ont pas usedHeroIds ; on les reconstruit à la volée.
        if(c.usedHeroIds!==undefined && (!Array.isArray(c.usedHeroIds) ||
          c.usedHeroIds.length>MAX_COMBAT_WAIFUS || new Set(c.usedHeroIds).size!==c.usedHeroIds.length ||
          c.usedHeroIds.some(id=>typeof id!=='string' || !id)))return false;
        if(event.state==='awaiting_switch' && (!Array.isArray(c.knockedOutIds)||!c.knockedOutIds.length))return false;
        if(event.state==='won' && event.enemy.hp!==0)return false;
      }
      if(tower.room==='rest') return false;
    }else if(tower.room==='event') return false;
    return true;
  }
  function createEnemy(floor){
    const level=EVOLUTION.enemyLevelForFloor(floor);
    const pool=HERO_CLASSES; // Les vingt et un personnages sont capturables dès le premier étage.
    const cls=pool[Math.floor(Math.random()*pool.length)];
    const {stats,maxHp}=EVOLUTION.characterStats(cls.id,level);
    const towerStatBonus=EVOLUTION.enemyTowerStatBonus(floor);
    for(const key of ['force','rapidite','constitution'])stats[key]+=towerStatBonus;
    return {id:makeId(),classId:cls.id,level,stats,maxHp,hp:maxHp,energy:100,towerStatBonus};
  }
  function chooseEvent(floor){
    const roll=Math.random();
    if(roll<.6)return {type:'combat',state:'pending',enemy:createEnemy(floor)};
    if(roll<.9)return {type:'chest',state:'pending'};
    return {type:'trap',state:'pending'};
  }
  function appendTowerHistory(tower,message){
    const entries=Array.isArray(tower.history)?tower.history.filter(t=>typeof t==='string').slice(0,3):[];
    tower.history=[message,...entries].slice(0,4);
  }

  function validSlot(slot){
    if (!slot || typeof slot!=='object' || Array.isArray(slot) || slot.format!==FORMAT || slot.version!==1 ||
      (slot.saveRevision!==undefined && !n(slot.saveRevision)) ||
      typeof slot.id!=='string' || !slot.id || slot.id.length>90 ||
      typeof slot.label!=='string' || !safeText(slot.label) || slot.label.length>36 ||
      typeof slot.createdAt!=='string' || typeof slot.updatedAt!=='string') return false;
    const d=slot.data;
    if(!d || typeof d!=='object' || !d.profile || !Array.isArray(d.waifus) || d.waifus.length===0 ||
      typeof d.profile.pseudo!=='string' || !safeText(d.profile.pseudo) || d.profile.pseudo.length>22 ||
      !validTower(d.tower) ||
      typeof d.activeWaifuId!=='string' || !d.food || !n(d.food.small) || !n(d.food.large) ||
      (d.potions!==undefined && !SHOP.validInventory(d.potions)) || !RENAISSANCE.validCount(d.renaissances) ||
      !d.bonuses || !n(d.bonuses.force) || !n(d.bonuses.rapidite) || !n(d.bonuses.constitution) ||
      (d.autoCombat!==undefined && typeof d.autoCombat!=='boolean') ||
      (d.hospital!==undefined && (!d.hospital || !Array.isArray(d.hospital.slots) || d.hospital.slots.length>3 ||
        d.hospital.slots.some(s=>typeof s.heroId!=='string'||!n(s.readyAt)) ||
        new Set(d.hospital.slots.map(s=>s.heroId)).size!==d.hospital.slots.length))) return false;
    const ids=new Set();
    for(const hero of d.waifus){
      if(!hero || typeof hero.id!=='string' || !hero.id || ids.has(hero.id) || !classMap.has(hero.classId) ||
        !EVOLUTION.validXP(hero) || ('rank' in hero) || ('morph' in hero) || ('evolutionPoints' in hero) ||
        !validBaseStats(hero) || !n(hero.maxHp) || !n(hero.hp) || hero.hp>hero.maxHp ||
        !n(hero.energy) || hero.energy>100 || (hero.injuredUntil!==undefined && !n(hero.injuredUntil)) ||
        (hero.nickname!==undefined && (typeof hero.nickname!=='string' || !safeText(hero.nickname) || safeText(hero.nickname).length>24))) return false;
      ids.add(hero.id);
    }
    if(d.hospital?.slots.some(s=>!ids.has(s.heroId)))return false;
    if(d.tower.combat?.usedHeroIds?.some(id=>!ids.has(id))||!RELAY.validReserveEffects(d,MAX_COMBAT_WAIFUS))return false;
    if(d.tower.event?.state==='captured' && !ids.has(d.tower.event.capturedWaifuId))return false;
    return ids.has(d.activeWaifuId);
  }
  function basicCharacter(classId){
    const chosen=classMap.get(classId);
    if(!chosen || chosen.starter===false)throw Error('Cette classe se capture dans la tour, elle ne peut pas être choisie au départ.');
    const {stats,maxHp}=EVOLUTION.characterStats(chosen.id,1);
    return {id:makeId(),classId:chosen.id,level:1,xp:0,stats,maxHp,hp:maxHp,energy:100,injuredUntil:0};
  }
  function newSlot(label,pseudo,classId){
    const hero=basicCharacter(classId), date=nowISO();
    return {format:FORMAT,version:1,id:makeId(),label,createdAt:date,updatedAt:date,
      data:{profile:{pseudo},waifus:[hero],activeWaifuId:hero.id,autoCombat:false,renaissances:0,food:{small:0,large:0},potions:SHOP.empty(),
        bonuses:{force:0,rapidite:0,constitution:0},hospital:{slots:[]},
        tower:{floor:1,room:'rest',record:1,event:null,combat:null,activeTraps:[],history:['Première salle de repos.']},
        createdAt:date,lastSavedAt:date}};
  }

  function koIds(tower){
    return Array.isArray(tower?.combat?.knockedOutIds) ? tower.combat.knockedOutIds : [];
  }
  function heroAvailable(hero,tower=null){
    return !!hero && hero.hp>0 && !(hero.injuredUntil>0) &&
      !(['fighting','awaiting_switch'].includes(tower?.event?.state) && koIds(tower).includes(hero.id));
  }
  // Utilise d'abord le suivi V12.0.6. Pour une ancienne sauvegarde en combat,
  // déduit les héroïnes engagées des KO et de la titulaire active : aucune remise
  // à zéro gratuite du compteur lors d'une mise à jour.
  function combatParticipants(data){return RELAY.participants(data);}
  function availableReserves(data){return RELAY.availableReserves(data,heroAvailable,MAX_COMBAT_WAIFUS);}
  function canEngageRelay(data,heroId){
    return availableReserves(data).some(hero=>hero.id===heroId);
  }
  function makeHpBar(hero,extraClass=''){
    const ratio=hero.maxHp>0?hero.hp/hero.maxHp:0;
    const holder=mkEl('div',`waifu-health ${extraClass}`);
    const label=mkEl('span','waifu-health-label',`❤️ ${hero.hp} / ${hero.maxHp} PV`);
    const track=mkEl('div','waifu-health-track');
    const fill=mkEl('span',`waifu-health-fill ${ratio>0.65?'is-green':ratio>0.35?'is-yellow':'is-red'}`);
    fill.style.width=`${Math.max(0,Math.min(100,ratio*100))}%`;
    track.append(fill);holder.append(label,track);return holder;
  }
  function injurySeconds(hero){
    return Math.max(0,Math.ceil((Number(hero?.injuredUntil||0)-Date.now())/1000));
  }
  function currentHeroStatus(hero,tower=null){
    if(['fighting','awaiting_switch'].includes(tower?.event?.state) && koIds(tower).includes(hero.id))return '💀 KO — combat en cours';
    if(hero.injuredUntil>0)return `🏥 Hospitalisée · ${injurySeconds(hero)} s`;
    if(hero.hp<=0)return '💀 KO';
    return '';
  }
  // Les soins n'existent que dans les trois lits de l'hôpital. Le délai continue
  // hors ligne mais aucune blessure ne guérit spontanément sans hospitalisation.
  async function refreshRecoveredHeroes(){
    if(STATE.healBusy || STATE.actionBusy || !STATE.storage)return;
    STATE.healBusy=true;
    let changed=false;
    try{
      for(const saved of [...STATE.slots.values()]){
        if(!saved.data.hospital?.slots?.some(b=>b.readyAt<=Date.now()))continue;
        const copy=clone(saved),count=HOSPITAL.complete(copy.data);
        if(!count)continue;
        copy.updatedAt=nowISO();copy.data.lastSavedAt=copy.updatedAt;
        await saveSlot(copy);changed=true;
      }
      if(changed){
        if(STATE.screen==='play'){
          renderGame();
          if(STATE.activeTab==='hopital')MOTION?.sparkle('hospitalWorking','SOINS TERMINÉS !','💚');
        }else renderSaveList();
      }
    }catch(err){console.error('Soins hospitaliers :',err);}
    finally{STATE.healBusy=false;}
    for(const node of document.querySelectorAll('[data-injury-until]')){
      const left=Math.max(0,Math.ceil((Number(node.dataset.injuryUntil)-Date.now())/1000));
      node.textContent=`🏥 ${left} s`;
    }
    if(STATE.screen==='play' && STATE.activeTab==='hopital')paintHospitalTimers();
  }

  // Les identifiants propres à la V2 isolent les parties du jeu original.
  const revision=slot=>n(slot?.saveRevision)?slot.saveRevision:0;
  const SAVE_CONFLICT='Cette partie a été modifiée dans une autre fenêtre. Actualise le jeu avant de continuer pour ne rien écraser.';
  function storageStatus(message){
    const box=$('storageStatus');if(box)box.textContent=message;
  }
  function idbOpen(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB || typeof indexedDB.open!=='function'){reject(Error('IndexedDB indisponible'));return;}
      let req;try{req=indexedDB.open(DB_NAME,1);}catch(e){reject(e);return;}
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE_NAME))req.result.createObjectStore(STORE_NAME,{keyPath:'id'});};
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error||Error('Impossible d’ouvrir IndexedDB'));
      req.onblocked=()=>reject(Error('IndexedDB bloquée'));
    });
  }
  function idbAll(db){
    return new Promise((resolve,reject)=>{
      let req;try{req=db.transaction(STORE_NAME,'readonly').objectStore(STORE_NAME).getAll();}catch(e){reject(e);return;}
      req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error||Error('Lecture impossible'));
    });
  }
  function idbChange(db,method,value){
    return new Promise((resolve,reject)=>{
      let tx;try{tx=db.transaction(STORE_NAME,'readwrite');tx.objectStore(STORE_NAME)[method](value);}catch(e){reject(e);return;}
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Transaction annulée'));
      tx.onerror=()=>reject(tx.error||Error('Écriture impossible'));
    });
  }
  // Contrôle de révision DANS la même transaction. Deux onglets ne peuvent pas
  // modifier silencieusement la même sauvegarde à partir de copies anciennes.
  function idbGuardedPut(db,slot,expectedRevision,expectedUpdatedAt){
    return new Promise((resolve,reject)=>{
      let tx,conflict=false;
      try{
        tx=db.transaction(STORE_NAME,'readwrite');
        const store=tx.objectStore(STORE_NAME);
        const req=store.get(slot.id);
        req.onsuccess=()=>{
          const actual=req.result;
          if((actual?revision(actual):0)!==expectedRevision || (!actual && expectedRevision!==0) ||
            (actual?.updatedAt||null)!==expectedUpdatedAt){
            conflict=true;tx.abort();return;
          }
          store.put(slot);
        };
        req.onerror=()=>tx.abort();
      }catch(error){reject(error);return;}
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(conflict?Error(SAVE_CONFLICT):tx.error||Error('Écriture impossible'));
      tx.onerror=()=>{};
    });
  }
  function idbGuardedDelete(db,id,expectedRevision,expectedUpdatedAt){
    return new Promise((resolve,reject)=>{
      let tx,conflict=false;
      try{
        tx=db.transaction(STORE_NAME,'readwrite');
        const store=tx.objectStore(STORE_NAME);
        const request=store.get(id);
        request.onsuccess=()=>{
          if(!request.result || revision(request.result)!==expectedRevision ||
            request.result.updatedAt!==expectedUpdatedAt){
            conflict=true;tx.abort();return;
          }
          store.delete(id);
        };
        request.onerror=()=>tx.abort();
      }catch(error){reject(error);return;}
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(conflict?Error(SAVE_CONFLICT):tx.error||Error('Suppression impossible'));
      tx.onerror=()=>{};
    });
  }
  function localCheck(){
    const key=LOCAL_PREFIX+'_test';localStorage.setItem(key,'ok');localStorage.removeItem(key);
  }
  function readTombstones(){
    try{const raw=JSON.parse(localStorage.getItem(TOMBSTONE_KEY)||'[]');
      return new Set(Array.isArray(raw)?raw.filter(x=>typeof x==='string'&&x.length<=90):[]);
    }catch(_){return new Set();}
  }
  function markDeleted(id){
    const dead=readTombstones();dead.add(id);
    // Identifiants V1–V10: UUID uniques. Une limite évite un stockage sans fin.
    const ids=[...dead].slice(-3000);
    localStorage.setItem(TOMBSTONE_KEY,JSON.stringify(ids));
  }
  function localAll(){
    const slots=[];for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);if(!key||!key.startsWith(LOCAL_PREFIX))continue;
      try{const slot=EVOLUTION.rebalanceLegacySlot(JSON.parse(localStorage.getItem(key)));if(validSlot(slot)&&key===LOCAL_PREFIX+slot.id)slots.push(slot);}catch(e){console.warn('Sauvegarde illisible, non effacée',key,e);}
    }
    return slots;
  }
  function preferSlot(a,b){
    if(!a)return b;if(!b)return a;
    if(revision(a)!==revision(b))return revision(a)>revision(b)?a:b;
    return (Date.parse(a.updatedAt)||0)>=(Date.parse(b.updatedAt)||0)?a:b;
  }
  async function initializeStorage(){
    clearWarning();
    let db=null,localOK=false,remote=[],onDisk=[],idbError=null;
    try{db=await idbOpen();remote=await idbAll(db);}catch(error){idbError=error;try{db?.close();}catch(_){}db=null;
      console.warn('IndexedDB indisponible :',error);}
    try{localCheck();localOK=true;onDisk=localAll();}catch(error){console.warn('Copie locale indisponible :',error);}
    if(!db && !localOK){STATE.storage=null;
      showWarning('Aucun stockage disponible. Le jeu ne peut pas sauvegarder : vérifie les autorisations du navigateur.');
      storageStatus('⚠ Sauvegardes indisponibles');return;
    }
    const removed=localOK?readTombstones():new Set();
    const chosen=new Map();
    for(const slot of remote){EVOLUTION.rebalanceLegacySlot(slot);if(validSlot(slot)&&!removed.has(slot.id))chosen.set(slot.id,slot);}
    for(const slot of onDisk){if(!removed.has(slot.id))chosen.set(slot.id,preferSlot(chosen.get(slot.id),slot));}
    for(const slot of chosen.values()){HOSPITAL.ensure(slot.data);HOSPITAL.complete(slot.data);}
    STATE.slots=chosen;
    STATE.storage=db?{mode:'indexeddb',db,localBackup:localOK}:{mode:'localStorage',localBackup:localOK};
    // Les parties créées en mode secours local sont rapatriées sans écraser
    // les versions plus récentes de la base. Un échec de migration ne les efface pas.
    if(db){
      try{
        const existing=new Map(remote.filter(validSlot).map(slot=>[slot.id,slot]));
        for(const slot of chosen.values()){
          const fromDb=existing.get(slot.id);
          if(!fromDb || fromDb!==preferSlot(fromDb,slot))await idbChange(db,'put',clone(slot));
        }
      }catch(error){console.warn('Migration IndexedDB incomplète :',error);
        if(localOK){STATE.storage={mode:'localStorage',localBackup:true};
          showWarning('Stockage principal indisponible : les parties sont conservées dans le stockage local. Exporte-les en JSON par précaution.');}
      }
    }
    if(localOK){
      // Copie de secours : best effort. Ne supprime JAMAIS la source en cas d'échec.
      try{for(const slot of chosen.values())localStorage.setItem(LOCAL_PREFIX+slot.id,JSON.stringify(slot));}
      catch(error){console.warn('Copie de secours locale incomplète :',error);}
    }
    if(STATE.storage.mode==='indexeddb'){
      storageStatus(localOK?'💾 IndexedDB + copie de secours locale':'💾 IndexedDB (export JSON conseillé)');
    }else{
      storageStatus('💾 Stockage local · pense à exporter tes parties');
      if(idbError)console.info('Continuité V2 : sauvegardes locales conservées.');
    }
  }
  async function saveSlot(slot){
    if(!STATE.storage)throw Error('Stockage indisponible');
    if(!validSlot(slot))throw Error('Sauvegarde invalide');
    const original=STATE.slots.get(slot.id);
    const expected=revision(original),expectedUpdatedAt=original?.updatedAt||null;
    const copy=clone(slot);
    copy.saveRevision=expected+1;
    if(STATE.storage.mode==='indexeddb'){
      try{await idbGuardedPut(STATE.storage.db,copy,expected,expectedUpdatedAt);}
      catch(error){
        if(error.message===SAVE_CONFLICT)throw error;
        // Si IndexedDB échoue à l'écriture, la sauvegarde reste possible
        // via localStorage, avec notification explicite au joueur.
        try{localCheck();
          const raw=localStorage.getItem(LOCAL_PREFIX+copy.id);
          if(raw && (revision(JSON.parse(raw))!==expected || JSON.parse(raw).updatedAt!==expectedUpdatedAt))throw Error(SAVE_CONFLICT);
          localStorage.setItem(LOCAL_PREFIX+copy.id,JSON.stringify(copy));
          STATE.storage={mode:'localStorage',localBackup:true};
          showWarning('⚠ IndexedDB a refusé une écriture. Sauvegarde conservée localement : export JSON conseillé.');
          storageStatus('💾 Stockage local de secours');
        }catch(localError){throw localError.message===SAVE_CONFLICT?localError:error;}
      }
      if(STATE.storage.mode==='indexeddb' && STATE.storage.localBackup){
        try{localStorage.setItem(LOCAL_PREFIX+copy.id,JSON.stringify(copy));}
        catch(error){console.warn('Copie locale de secours non mise à jour :',error);
          storageStatus('💾 IndexedDB actif · copie de secours indisponible');}
      }
    }else{
      const key=LOCAL_PREFIX+copy.id;
      const raw=localStorage.getItem(key);
      if(raw && (revision(JSON.parse(raw))!==expected || JSON.parse(raw).updatedAt!==expectedUpdatedAt))throw Error(SAVE_CONFLICT);
      if(!raw && expected!==0)throw Error(SAVE_CONFLICT);
      localStorage.setItem(key,JSON.stringify(copy));
    }
    STATE.slots.set(copy.id,copy);
  }
  async function removeSlot(id){
    if(!STATE.storage)throw Error('Stockage indisponible');
    // On vérifie d'abord si une autre fenêtre a enregistré une version plus récente.
    const local=(()=>{try{return JSON.parse(localStorage.getItem(LOCAL_PREFIX+id));}catch(_){return null;}})();
    if(STATE.storage.mode==='localStorage' && local &&
      (revision(local)!==revision(STATE.slots.get(id)) || local.updatedAt!==STATE.slots.get(id)?.updatedAt))throw Error(SAVE_CONFLICT);
    if(STATE.storage.mode==='indexeddb'){
      // La suppression IDB est effectuée avant toute suppression de secours.
      await idbGuardedDelete(STATE.storage.db,id,revision(STATE.slots.get(id)),STATE.slots.get(id)?.updatedAt);
    }
    try{markDeleted(id);localStorage.removeItem(LOCAL_PREFIX+id);}catch(error){
      if(STATE.storage.mode==='localStorage'){
        // Si le retrait local échoue, ne prétendons pas que la suppression a réussi.
        throw error;
      }
      console.warn('Suppression du miroir local impossible :',error);
    }
    STATE.slots.delete(id);
  }
  function listSlots(){return [...STATE.slots.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
  function nextPartyName(){
    const used=new Set(listSlots().map(s=>s.label.toLocaleLowerCase('fr')));
    let i=1;while(used.has(`partie ${i}`))i++;
    return `Partie ${i}`;
  }
  function mkEl(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
  function mkButton(text,style,onClick){const b=mkEl('button',`btn ${style}`,text);b.type='button';b.addEventListener('click',onClick);return b;}
  function renderSaveList(){
    const slots=listSlots();window.BelimonI18n?.addProtectedNames(slots.flatMap(slot=>[slot.label,slot.data.profile.pseudo,...slot.data.waifus.map(w=>w.nickname)]));const holder=$('saveList');holder.replaceChildren();
    $('saveCount').textContent=`${slots.length} PARTIE${slots.length===1?'':'S'}`;
    $('exportAllBtn').disabled=!slots.length;
    if(!slots.length){holder.append(mkEl('div','save-empty','Aucune partie pour le moment.\nCrée ta première aventure !'));return;}
    for(const slot of slots){
      const hero=slot.data.waifus.find(w=>w.id===slot.data.activeWaifuId)||slot.data.waifus[0];
      const cl=classMap.get(hero.classId);const card=mkEl('article','save-card');
      const img=mkEl('img','save-thumb');img.src=heroPortrait(hero);img.alt='Portrait de '+heroName(hero);img.loading='lazy';
      const info=mkEl('div','save-info');
      info.append(mkEl('h4','',slot.label));
      info.append(mkEl('p','',`${slot.data.profile.pseudo} · ${heroName(hero)}${hero.nickname?' ('+cl.name+')':''} · Niveau ${hero.level} · Étage ${slot.data.tower.floor}`));
      info.append(mkEl('small','',`Modifiée le ${safeDate(slot.updatedAt)}`));
      const buttons=mkEl('div','save-controls');
      buttons.append(mkButton('▶ Continuer','primary small',()=>loadGame(slot.id)));
      buttons.append(mkButton('↧ Exporter','subdued small',()=>exportSlot(slot.id)));
      buttons.append(mkButton('Supprimer','danger small',()=>confirmDelete(slot.id)));
      card.append(img,info,buttons);holder.append(card);
    }
  }
  // Les morceaux suivent automatiquement l'écran et l'état du combat.
  // La lecture est tentée dès le chargement ; certains navigateurs attendent un geste.
  function syncAudioScene(){
    const slot=STATE.slots.get(STATE.currentId);
    const ev=(STATE.screen==='play' || (STATE.screen==='guide'&&STATE.guideReturnScreen==='play'))?slot?.data.tower.event:null;
    AUDIO.setScene(ev?.type==='combat' && ['fighting','awaiting_switch'].includes(ev.state)
      ?'combat':ev?.type==='combat' && ev.state==='pending'?'preparation':'exploration');
  }
  function paintAudioSettings(){
    const config=AUDIO.getSettings();
    const volumes=[config.musicVolume,config.combatVolume,config.sfxVolume];
    const unified=volumes.every(v=>v===volumes[0]);
    const masterValue=unified?volumes[0]:Math.round((volumes.reduce((sum,v)=>sum+v,0)/volumes.length)/5)*5;
    $('masterVolume').value=masterValue;
    $('masterVolumeValue').textContent=unified?`${masterValue} %`:'Personnalisé';
    $('musicEnabled').checked=config.music;
    $('sfxEnabled').checked=config.sfx;
    $('musicVolume').value=config.musicVolume;
    $('combatVolume').value=config.combatVolume;
    $('sfxVolume').value=config.sfxVolume;
    $('musicVolume').disabled=!config.music;
    $('combatVolume').disabled=!config.music;
    $('sfxVolume').disabled=!config.sfx;
    $('musicVolumeValue').textContent=`${config.musicVolume} %`;
    $('combatVolumeValue').textContent=`${config.combatVolume} %`;
    $('sfxVolumeValue').textContent=`${config.sfxVolume} %`;
    $('audioSettingsBtn').textContent='⚙️ Paramètres';
  }
  function openAudioSettings(){paintAudioSettings();$('audioOverlay').hidden=false;$('audioClose').focus();}
  function closeAudioSettings(){$('audioOverlay').hidden=true;$(STATE.screen==='home'?'homeSettingsBtn':'audioSettingsBtn').focus();}
  function showScreen(name){
    $('fighterOverlay').hidden=true;
    STATE.screen=name;
    if(name!=='play')resetSaleSelection();
    document.body.dataset.belimonScreen=name;
    if(name!=='play')$('relayOverlay').hidden=true;
    for(const key of ['home','menu','create','play','guide'])$(key+'Screen').hidden=key!==name;
    $('gameHeaderActions').hidden=name!=='play';
    if(name==='menu')renderSaveList();
    syncAudioScene();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function openGuide(){
    if(STATE.screen==='guide')return;
    STATE.guideReturnScreen=STATE.screen;
    // Un combat ne doit pas progresser pendant la lecture : pause immédiate.
    if(STATE.turnClock)pauseDecisions(STATE.turnClock,Date.now());
    window.BellymonGuide.show('classes');
    showScreen('guide');
    $('guideBackBtn').focus();
  }
  function closeGuide(){
    if(STATE.screen!=='guide')return;
    const previous=STATE.guideReturnScreen;
    showScreen(['home','menu','create','play'].includes(previous)?previous:'home');
    $('openGuideBtn').focus();
  }
  function renderClassPicker(){
    const holder=$('classPicker');holder.replaceChildren();
    for(const cls of ['griffeuse','epeiste','archere_arcanique'].map(id=>classMap.get(id)).filter(c=>c?.starter!==false)){
      const selected=cls.id===STATE.chosenClass;
      const item=mkEl('button',`class-option${selected?' selected':''}`);item.type='button';
      item.setAttribute('role','radio');item.setAttribute('aria-checked',String(selected));
      item.dataset.classId=cls.id;
      const img=mkEl('img');img.src=portrait(cls.id);img.alt=cls.name+' — niveau 1';img.loading='lazy';
      item.append(img,mkEl('strong','',`${cls.icon} ${cls.name}`),mkEl('small','',cls.role),mkEl('span','chosen-mark','✓'));
      item.addEventListener('click',()=>{STATE.chosenClass=cls.id;renderClassPicker();});
      holder.append(item);
    }
  }
  function openCreate(){
    $('partyName').value=nextPartyName();$('playerName').value='';$('createError').hidden=true;
    STATE.chosenClass='epeiste';renderClassPicker();showScreen('create');$('partyName').focus();
  }
  function createError(msg){$('createError').textContent=msg;$('createError').hidden=false;}
  async function handleCreate(event){
    event.preventDefault();$('createError').hidden=true;
    const label=safeText($('partyName').value),pseudo=safeText($('playerName').value);
    if(!label||label.length>36){createError('Le nom de partie doit contenir entre 1 et 36 caractères.');return;}
    if(pseudo.length<2||pseudo.length>22){createError('Le pseudo doit contenir entre 2 et 22 caractères.');return;}
    if(!STATE.storage){createError('Sauvegarde impossible : le stockage du navigateur est indisponible.');return;}
    const button=$('createForm').querySelector('[type=submit]');button.disabled=true;
    try{const slot=newSlot(label,pseudo,STATE.chosenClass);await saveSlot(slot);STATE.currentId=slot.id;STATE.activeTab='tour';STATE.shopMode='buy';renderGame();showScreen('play');showToast('Partie créée et sauvegardée !');}
    catch(e){console.error(e);createError('Impossible de créer la partie. Vérifie le stockage du navigateur.');}
    finally{button.disabled=false;}
  }
  function openTab(name){
    if (!['tour','waifus','bonus','boutique','hopital','renaissance'].includes(name)) return;
    if(name!=='tour')$('fighterOverlay').hidden=true;
    if(name!=='waifus'&&STATE.saleMode)resetSaleSelection();
    if(name==='boutique'&&STATE.activeTab!=='boutique')STATE.shopMode='buy';
    STATE.activeTab=name;
    for (const key of ['tour','waifus','bonus','boutique','hopital','renaissance']) {
      const panel=$('pane'+key[0].toUpperCase()+key.slice(1));
      const tab=$('tab'+key[0].toUpperCase()+key.slice(1));
      panel.hidden=key!==name;
      tab.classList.toggle('active',key===name);
      tab.setAttribute('aria-selected',String(key===name));
      tab.tabIndex=key===name?0:-1;
    }
    if(name==='waifus')paintSaleSelection(STATE.slots.get(STATE.currentId));
    if(name==='hopital')renderHospital(STATE.slots.get(STATE.currentId));
    if(name==='boutique')renderShop(STATE.slots.get(STATE.currentId));
    if(name==='renaissance')renderRenaissance(STATE.slots.get(STATE.currentId));
  }
  function renderOwnedGrid(slot){
    const owned=$('ownedGrid');owned.replaceChildren();
    // V14.6 : la combattante active est toujours la première carte de la collection.
    // Les autres gardent le tri habituel du niveau décroissant, sans changer la sauvegarde.
    const heroes=leveledHeroes(slot.data.waifus);
    const activeIndex=heroes.findIndex(hero=>hero.id===slot.data.activeWaifuId);
    if(activeIndex>0)heroes.unshift(heroes.splice(activeIndex,1)[0]);
    $('collectionCount').textContent=`${heroes.length} WAIFU${heroes.length>1?'S':''}`;
    for(const hero of heroes){
      const cls=classMap.get(hero.classId);
      const displayName=heroName(hero);
      const isActive=hero.id===slot.data.activeWaifuId;
      const card=mkEl('button',`owned-card${isActive?' is-active':''}`);
      card.type='button';card.dataset.heroId=hero.id;
      card.setAttribute('aria-label',`${displayName}, ${cls.role}, niveau ${hero.level}${isActive?', combattante active':''}. Voir sa fiche`);
      const img=mkEl('img');img.src=heroPortrait(hero);img.alt=`Illustration de ${displayName}`;img.loading='lazy';
      const hdr=mkEl('div','owned-card-header');
      hdr.append(mkEl('strong','',`${cls.icon} ${displayName}`),mkEl('span','tiny-rank',`Niv. ${hero.level}`));
      if(hero.nickname)hdr.firstChild.setAttribute('data-i18n-static','');
      card.append(img,hdr,mkEl('small','',`${isActive?'✓ Active · ':''}${hero.nickname?cls.name+' · ':''}${cls.role}`));
      card.append(makeHpBar(hero,'collection-life'));
      const status=currentHeroStatus(hero,slot.data.tower);
      if(status){
        const label=mkEl('span','owned-injury-status',status);
        if(hero.injuredUntil>0){label.dataset.injuryUntil=String(hero.injuredUntil);label.textContent=`🤕 ${injurySeconds(hero)} s`;}
        card.append(label);card.classList.add('is-injured');
      }
      const chip=mkEl('span','owned-sale-chip');chip.hidden=true;card.append(chip);
      card.addEventListener('click',()=>STATE.saleMode?toggleWaifuForSale(hero.id):openHeroDetail(hero.id));
      owned.append(card);
    }
    paintSaleSelection(slot);
  }
  function isSaleBusy(){return STATE.actionBusy||STATE.feedBusy||STATE.shopBusy||STATE.autoTowerBusy||STATE.enemyThinking;}
  function resetSaleSelection(){
    STATE.saleMode=false;STATE.saleSelection.clear();
  }
  function paintSaleSelection(slot){
    const toggle=$('saleModeBtn'),controls=$('saleBatchControls'),button=$('saleBatchBtn'),help=$('saleSelectionHint'),owned=$('ownedGrid');
    const data=slot?.data,canChoose=!!data&&data.waifus.length>1&&!SHOP.inCombat(data);
    if(!canChoose)resetSaleSelection();
    const byId=new Map((data?.waifus||[]).map(hero=>[hero.id,hero]));
    for(const id of STATE.saleSelection)if(!byId.has(id))STATE.saleSelection.delete(id);
    toggle.disabled=!canChoose||isSaleBusy();
    toggle.title=!canChoose?(data?.waifus.length<2?'Tu dois conserver au moins une waifu.':'Vente indisponible pendant un combat.'):'Sélectionner plusieurs waifus à vendre';
    toggle.textContent=STATE.saleMode?'✕ Annuler':'☑ Sélectionner';
    toggle.setAttribute('aria-pressed',String(STATE.saleMode));
    owned.classList.toggle('is-sale-mode',STATE.saleMode);controls.hidden=!STATE.saleMode;
    toggle.parentElement.classList.toggle('is-selecting',STATE.saleMode);
    $('collectionHelp').textContent=STATE.saleMode?'Touchez les cartes à vendre pour les sélectionner.':'Touchez une carte pour voir sa fiche et son illustration.';
    if(STATE.saleMode&&data){
      const ids=[...STATE.saleSelection],offer=SALE.plan(data,ids);
      $('saleSelectionCount').textContent=ids.length===1?'1 waifu sélectionnée':`${ids.length} waifus sélectionnées`;
      button.textContent=`🥩 Vendre · ${offer.price} steaks`;
      button.disabled=!offer.allowed||isSaleBusy();
      help.textContent=offer.allowed?'Prix fixe : 5 steaks par niveau.':offer.reason;
      help.hidden=false;
    }else{button.disabled=true;help.hidden=true;}
    for(const card of owned.querySelectorAll('[data-hero-id]')){
      const hero=byId.get(card.dataset.heroId);if(!hero)continue;
      const chosen=STATE.saleMode&&STATE.saleSelection.has(hero.id),chip=card.querySelector('.owned-sale-chip');
      const cls=classMap.get(hero.classId);
      card.classList.toggle('is-sale-selected',chosen);
      if(STATE.saleMode)card.setAttribute('aria-pressed',String(chosen));else card.removeAttribute('aria-pressed');
      card.setAttribute('aria-label',`${heroName(hero)}, ${cls.role}, niveau ${hero.level}${hero.id===data.activeWaifuId?', combattante active':''}. ${STATE.saleMode?'Sélectionner pour la vente':'Voir sa fiche'}`);
      chip.hidden=!STATE.saleMode;
      if(STATE.saleMode)chip.textContent=`${chosen?'✓':'☐'} ${SALE.price(hero.level)} steaks`;
    }
  }
  function toggleSaleMode(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||isSaleBusy()||$('saleModeBtn').disabled)return;
    if(STATE.saleMode)resetSaleSelection();else STATE.saleMode=true;
    paintSaleSelection(slot);
  }
  function toggleWaifuForSale(id){
    const slot=STATE.slots.get(STATE.currentId);if(!slot||!STATE.saleMode||isSaleBusy())return;
    if(STATE.saleSelection.has(id))STATE.saleSelection.delete(id);
    else {
      const offer=SALE.plan(slot.data,id);
      if(!offer.allowed){showToast(offer.reason);return;}
      STATE.saleSelection.add(id);
    }
    paintSaleSelection(slot);
  }
  function paintHospitalTimers(){
    for(const node of document.querySelectorAll('[data-hospital-ready]')){
      const secs=Math.max(0,Math.ceil((Number(node.dataset.hospitalReady)-Date.now())/1000));
      node.textContent=`⏳ ${secs} s restantes`;
      const duration=Number(node.dataset.hospitalDuration);
      const remaining=Math.max(0,Number(node.dataset.hospitalReady)-Date.now());
      const bar=node.parentElement?.querySelector('.v16-heal-progress-fill');
      if(bar && duration>0)bar.style.width=`${Math.min(100,Math.max(0,100*(duration-remaining)/duration))}%`;
    }
  }
  // Boutique : les six anciennes classes, les combats et les récompenses restent inchangés.
  // Les anciennes sauvegardes sans inventaire de potions sont acceptées sans migration destructive.
  function selectShopMode(mode){
    if(mode!=='buy'&&mode!=='sell')return;
    if(STATE.activeTab!=='boutique'||$('shopWorking').hidden)return;
    STATE.shopMode=mode;renderShop(STATE.slots.get(STATE.currentId));
  }
  function renderShop(slot){
    if(!slot)return;
    const data=slot.data,food=data.food;
    const locked=data.tower.floor!==1;
    $('shopLocked').hidden=!locked;
    $('shopWorking').hidden=locked;
    if(locked)return;
    const fighting=SHOP.inCombat(data),canBuy=!fighting && !isSaleBusy(),inventory=data.potions||SHOP.empty();
    const wallet=$('shopWallet');wallet.replaceChildren(
      mkEl('span','','🥩 Steaks : '+food.small),mkEl('span','','🍖 Gigots : '+food.large)
    );
    const selling=STATE.shopMode==='sell';
    for(const [suffix,active] of [['Buy',!selling],['Sell',selling]]){
      const tab=$('shop'+suffix+'Tab');tab.classList.toggle('active',active);
      tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      $('shop'+suffix+'Pane').hidden=!active;
    }
    const buyNotice=$('shopPurchaseNotice'),sellNotice=$('shopSaleNotice');
    buyNotice.classList.toggle('is-locked',fighting);sellNotice.classList.toggle('is-locked',fighting);
    buyNotice.textContent=fighting?'⚔️ Achats interdits pendant un combat.':
      'Achète des potions avec des steaks ou des gigots. Utilise-les ensuite depuis la fiche d’une waifu.';
    sellNotice.textContent=fighting?'⚔️ Ventes indisponibles pendant un combat.':
      'Revends tes potions uniquement en steaks. Choisis la quantité et confirme le total.';
    const buyOffers=$('shopOffers'),sellOffers=$('shopResaleOffers');
    buyOffers.replaceChildren();sellOffers.replaceChildren();
    const offers=selling?sellOffers:buyOffers;
    for(const type of SHOP.TYPES){
      const item=SHOP.POTIONS[type];
      const card=mkEl('article','shop-card');
      card.append(mkEl('span','shop-icon',item.icon),mkEl('h4','',item.name),
        mkEl('strong','shop-heal',`+${item.percent} % des PV max`));
      if(!selling){
        const owned=mkEl('p','shop-stock',`Stock : ${inventory[type]||0}`);owned.dataset.shopBuyStock=type;card.append(owned);
        const options=mkEl('div','shop-purchase-buttons');
        for(const foodType of ['small','large']){
          const price=item[foodType],foodIcon=foodType==='small'?'🥩':'🍖';
          const btn=mkEl('button','btn subdued',`Acheter · ${price} ${foodIcon}`);
          btn.type='button';btn.dataset.shopBuy=type;btn.dataset.foodType=foodType;
          btn.disabled=!canBuy || food[foodType]<price;
          btn.title=`Coût en XP : ${price*(foodType==='small'?5:25)} XP`;
          options.append(btn);
        }
        card.append(options);offers.append(card);continue;
      }
      const stock=inventory[type]||0,unit=SHOP.salePrice(type);
      const sale=mkEl('div','shop-sale-controls');
      const owned=mkEl('p','shop-stock',`Stock : ${stock}`);owned.dataset.shopStock=type;
      const priceInfo=mkEl('p','shop-sale-price',`Revente : ${unit} steaks / potion`);
      const label=mkEl('label','shop-sale-quantity','Quantité');
      const quantity=mkEl('input','shop-sale-input');quantity.type='number';quantity.inputMode='numeric';
      quantity.min='1';quantity.max=String(stock);quantity.step='1';quantity.value=stock?'1':'0';
      quantity.dataset.shopQuantity=type;quantity.disabled=!canBuy||!stock;
      label.append(quantity);
      const sell=mkEl('button','btn subdued');sell.type='button';sell.dataset.shopSell=type;
      const update=()=>{
        const count=Number(quantity.value),total=count*unit;
        const valid=Number.isSafeInteger(count)&&count>=1&&count<=stock&&Number.isSafeInteger(total)&&Number.isSafeInteger(food.small+total);
        sell.textContent=`🥩 Vendre · ${valid?total:unit} steaks`;
        sell.disabled=!canBuy||!valid;
      };
      quantity.addEventListener('input',update);update();
      sale.append(owned,priceInfo,label,sell);
      card.append(sale);offers.append(card);
    }
  }
  async function purchasePotion(type,foodType){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||STATE.actionBusy||STATE.shopBusy)return;
    STATE.shopBusy=true;
    try{
      const updated=clone(slot),result=SHOP.buy(updated.data,type,foodType);
      updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
      await saveSlot(updated);
      AUDIO.playEffect('ui');renderGame();
      MOTION?.flash('shopOffers','v16-shop-success',1050);
      MOTION?.sparkle('shopWorking',result.item.name+' achetée !','🧪');
      showToast(`🧪 ${result.item.name} achetée pour ${result.price} ${foodType==='small'?'steaks':'gigots'} !`);
    }catch(err){console.error('Boutique (achat) :',err);showToast('⚠ Achat impossible : '+err.message);}
    finally{STATE.shopBusy=false;const current=STATE.slots.get(STATE.currentId);if(current&&STATE.activeTab==='boutique')renderShop(current);}
  }
  function requestSellPotion(type){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||isSaleBusy()||!SHOP.TYPES.includes(type))return;
    const field=$('shopResaleOffers').querySelector(`[data-shop-quantity="${type}"]`);
    const quantity=Number(field?.value),price=SHOP.salePrice(type)*quantity;
    try{SHOP.sell(clone(slot.data),type,quantity,price);}
    catch(err){showToast('⚠ Vente impossible : '+err.message);return;}
    openConfirm('Vendre des potions ?',`Vendre ${quantity} × ${SHOP.POTIONS[type].name} pour ${price} steaks ?`,async()=>{
      const current=STATE.slots.get(STATE.currentId);
      if(!current||current.id!==slot.id||isSaleBusy())return;
      STATE.shopBusy=true;
      try{
        const updated=clone(current),result=SHOP.sell(updated.data,type,quantity,price);
        updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
        await saveSlot(updated);AUDIO.playEffect('ui');renderGame();
        showToast(`🥩 Vente réussie : +${result.price} steaks.`);
      }catch(err){console.error('Boutique (vente) :',err);showToast('⚠ Vente impossible : '+err.message);}
      finally{STATE.shopBusy=false;const latest=STATE.slots.get(STATE.currentId);if(latest&&STATE.activeTab==='boutique')renderShop(latest);}
    });
    $('confirmAccept').textContent=`Vendre · ${price} steaks`;
  }
  async function usePotion(type,heroId){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||STATE.actionBusy||STATE.shopBusy||STATE.feedBusy)return;
    STATE.shopBusy=true;
    try{
      const updated=clone(slot),result=SHOP.use(updated.data,type,heroId);
      updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
      await saveSlot(updated);
      AUDIO.playEffect('heal');renderGame();
      const hero=updated.data.waifus.find(w=>w.id===heroId);
      MOTION?.flash('detailPortrait','v16-food-bounce',750);
      MOTION?.sparkle('waifuDetailOverlay',`+${result.healed} PV`,'💚');
      showToast(`💚 ${heroName(hero)} : +${result.healed} PV (${result.after}/${result.maxHp}) !`);
    }catch(err){console.error('Potion (soin) :',err);showToast('⚠ Potion inutilisable : '+err.message);}
    finally{STATE.shopBusy=false;refreshFeedForm();}
  }

  function renderHospital(slot){
    if(!slot)return;
    const data=slot.data;
    HOSPITAL.ensure(data);
    const locked=data.tower.floor!==1;
    $('tabHopital').classList.toggle('hospital-tab-locked',locked);
    $('hospitalLocked').hidden=!locked;
    $('hospitalWorking').hidden=locked;
    $('hospitalOccupancy').textContent=`${data.hospital.slots.length} / 3 LITS`;
    if(locked)return;
    const beds=$('hospitalBeds');beds.replaceChildren();
    for(let i=0;i<HOSPITAL.CAPACITY;i++){
      const bed=data.hospital.slots[i],hero=bed&&data.waifus.find(h=>h.id===bed.heroId);
      const card=mkEl('div',`hospital-bed${hero?' occupied':''}`);
      card.append(mkEl('strong','',`🛏️ Lit ${i+1}`));
      if(hero){
        const info=mkEl('div','hospital-bed-info');
        const photo=mkEl('img');photo.src=heroPortrait(hero);photo.alt=heroName(hero);
        const labels=mkEl('div');labels.append(mkEl('b','',heroName(hero)),makeHpBar(hero));
        const timer=mkEl('span','hospital-timer');timer.dataset.hospitalReady=String(bed.readyAt);
        timer.dataset.hospitalDuration=String(HOSPITAL.healDurationMs(hero));
        const progress=mkEl('div','v16-heal-progress');
        const fill=mkEl('div','v16-heal-progress-fill');progress.append(fill);
        labels.append(timer,progress);info.append(photo,labels);card.append(info);
      }else card.append(mkEl('p','hospital-empty','Libre'));
      beds.append(card);
    }
    const patients=$('hospitalPatients');patients.replaceChildren();
    const damaged=leveledHeroes(data.waifus.filter(hero=>hero.hp<hero.maxHp &&
      !data.hospital.slots.some(b=>b.heroId===hero.id)));
    if(!damaged.length)patients.append(mkEl('p','hospital-empty hospital-no-patients','✅ Aucun soin nécessaire'));
    for(const hero of damaged){
      const row=mkEl('div','hospital-patient');
      const photo=mkEl('img');photo.src=heroPortrait(hero);photo.alt=heroName(hero);
      const name=mkEl('div','hospital-patient-text');name.append(mkEl('b','',`${heroName(hero)} · ${hero.level}`),makeHpBar(hero));
      const seconds=(HOSPITAL.healDurationMs(hero)/1000).toLocaleString('fr-FR',{maximumFractionDigits:1});
      name.append(mkEl('small','',`⏳ ${seconds} s de soin`));
      const btn=mkEl('button','btn primary hospital-admit','🏥 Soigner');btn.type='button';
      btn.dataset.hospitalAdmit=hero.id;btn.disabled=data.hospital.slots.length>=HOSPITAL.CAPACITY || STATE.actionBusy || ['fighting','awaiting_switch'].includes(data.tower.event?.state);
      row.append(photo,name,btn);patients.append(row);
    }
    paintHospitalTimers();
  }
  async function admitHospital(heroId){
    const slot=STATE.slots.get(STATE.currentId);if(!slot)return;
    if(slot.data.tower.floor!==1){showToast('🔒 Retourne à l’étage 1 pour accéder à l’hôpital.');return;}
    try{HOSPITAL.start(clone(slot.data),heroId);}catch(err){showToast('⚠ '+err.message);return;}
    const ok=await commitBattle(data=>{HOSPITAL.start(data,heroId);});
    if(ok){
      AUDIO.playEffect('heal');
      const hero=slot.data.waifus.find(h=>h.id===heroId);
      const seconds=(HOSPITAL.healDurationMs(hero)/1000).toLocaleString('fr-FR',{maximumFractionDigits:1});
      MOTION?.flash('hospitalBeds','v16-pop',850);
      MOTION?.sparkle('hospitalWorking',`Soins commencés · ${seconds} s`,'💚');
      showToast(`🏥 Soins commencés : ${seconds} secondes.`);
    }
  }
  function renderBonuses(slot){
    const bonuses=$('bonusesGrid');bonuses.replaceChildren();
    for(const bonus of [
      {key:'force',icon:'💪',label:'Force'},
      {key:'rapidite',icon:'⚡',label:'Rapidité'},
      {key:'constitution',icon:'🛡️',label:'Constitution'}]){
      const level=slot.data.bonuses[bonus.key]||0;
      const extra=BONUSES.points(level);
      const card=mkEl('div','bonus-tile');
      card.title=`Bonus global ${bonus.label} : niveau ${level}, +${extra} à chaque waifu, y compris les futures captures.`;
      card.setAttribute('aria-label',card.title);
      card.append(mkEl('span','bonus-symbol',bonus.icon),mkEl('strong','bonus-name',bonus.label),
        mkEl('span','bonus-level',`Niveau ${level}`),mkEl('b','bonus-value',`+${extra}`));
      bonuses.append(card);
    }
  }
  function setEventIcon(icon,label){
    $('eventIcon').textContent=icon;
    $('eventIconLabel').textContent=label;
    $('eventIconContent').hidden=false;
    $('eventEnemyPortrait').hidden=true;
    window.BellymonIdle?.set('eventEnemyPortrait',null);
    $('eventFrame').classList.add('event-placeholder');
  }
  function setDesktopJournal(title,description){
    const heading=$('desktopJournalStatus');
    heading.textContent=title;
    heading.hidden=!title;
    $('desktopJournalHint').textContent=description;
  }
  function paintTurnReport(target,report){
    const panel=typeof target==='string'?$(target):target;
    panel.hidden=!report;
    if(!report){panel.removeAttribute('data-report-signature');return;}
    const signature=JSON.stringify(report);
    if(panel.dataset.reportSignature===signature)return;
    panel.dataset.reportSignature=signature;
    panel.querySelector('[data-report-turn]').textContent=report.turn?`Tour ${report.turn}`:'En attente';
    for(const side of ['player','enemy']){
      const entry=report[side],name=panel.querySelector(`[data-report-name="${side}"]`),
        action=panel.querySelector(`[data-report-action="${side}"]`),list=panel.querySelector(`[data-report-lines="${side}"]`);
      name.textContent=entry.name;
      action.textContent=entry.action;action.hidden=!entry.action;
      const lines=entry.lines.length?entry.lines:['Aucun effet à signaler.'];
      list.replaceChildren(...lines.map(line=>{
        const impact=/CRITIQUE|\b\d+ dégâts|\b\d+ PV|\bKO\b/i.test(line);
        const effect=/marquée|malus|transférée|bloqué|dissipé|active pendant|indigestion/i.test(line);
        return mkEl('li',impact?'is-impact':effect?'is-effect':'',line);
      }));
    }
  }
  function paintDesktopTurnReports(reports){
    const holder=$('desktopTurnReports');
    holder.hidden=!reports.length;
    const signature=JSON.stringify(reports);
    if(holder.dataset.reportSignature===signature)return;
    holder.dataset.reportSignature=signature;
    const template=$('desktopTurnReportTemplate');
    const groups=reports.map(report=>{
      const group=template.content.firstElementChild.cloneNode(true);
      paintTurnReport(group,report);
      return group;
    });
    holder.replaceChildren(...groups);
    holder.scrollTop=0; // Le dernier tour reste en haut ; les deux précédents sont consultables.
  }
  // L'effet affiché correspond au prochain tour à jouer et non au tour passé.
  function renderCombatHUD(slot){
    const tower=slot.data.tower;
    const ev=tower.event;
    const inFight=ev?.type==='combat' && ['fighting','awaiting_switch'].includes(ev.state);
    const hud=$('combatHud');
    hud.hidden=!inFight;
    for(const id of ['playerEffectsLine','enemyEffectsLine']){
      const line=$(id);line.replaceChildren();line.hidden=true;
    }
    if(!inFight){STATE.lastTurnIndicatorKey=null;return;}
    const view=COMBAT_UI.describe(tower.combat||{},tower.floor,tower.activeTraps,
      {player:slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId),enemy:ev.enemy});
    $('turnNumber').textContent=String(view.turn);
    const count=combatParticipants(slot.data).length;
    $('teamUsedCount').textContent=`👩 ${Math.min(count,MAX_COMBAT_WAIFUS)}/${MAX_COMBAT_WAIFUS}`;
    $('teamUsedCount').title=`${count} combattante(s) déjà engagée(s) sur ${MAX_COMBAT_WAIFUS} autorisées`;
    $('statusCount').textContent=String(view.count);
    $('statusDetailsBtn').classList.toggle('has-effects',view.count>0);
    $('statusDetailsBtn').title=view.count?`Consulter ${view.count} effet(s) actif(s)`:'Aucun effet en cours';
    const key=`${slot.id}|${tower.floor}|${ev.enemy.id}|${view.turn}`;
    if(STATE.lastTurnIndicatorKey!==key){
      STATE.lastTurnIndicatorKey=key;
      const chip=$('turnIndicator');
      chip.classList.remove('new-turn');
      void chip.offsetWidth;
      chip.classList.add('new-turn');
    }
    for(const [side,id] of [['player','playerEffectsLine'],['enemy','enemyEffectsLine']]){
      const items=view.sides[side];
      const line=$(id);line.hidden=!items.length;
      for(const item of items.slice(0,2)){
        const chip=mkEl('span',item.kind==='passive-power'?'effect-chip is-passive-power':'effect-chip',`${item.icon} ${item.label}`);
        chip.title=item.detail;line.append(chip);
      }
      if(items.length>2)line.append(mkEl('span','effect-chip',`+${items.length-2}`));
    }
  }
  function openEffectsDetails(){
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.tower.event?.type!=='combat' || !slot.data.tower.combat)return;
    const tower=slot.data.tower;
    const view=COMBAT_UI.describe(tower.combat,tower.floor,tower.activeTraps,
      {player:slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId),enemy:tower.event.enemy});
    const content=$('effectsContent');content.replaceChildren();
    const groups=[
      ['👩 Ta waifu',view.sides.player],
      ['⚔️ Adversaire',view.sides.enemy],
      ['☠️ Pièges de la tour',view.traps]
    ];
    for(const [heading,items] of groups){
      const section=mkEl('section','effect-section');
      section.append(mkEl('h3','effect-heading',heading));
      if(!items.length)section.append(mkEl('p','effect-none','Aucun effet en cours.'));
      for(const item of items)section.append(mkEl('div','effect-description',`${item.icon} ${item.detail}`));
      content.append(section);
    }
    $('effectsOverlay').hidden=false;$('effectsClose').focus();
  }
  function closeEffectsDetails(){
    if($('effectsOverlay').hidden)return;
    $('effectsOverlay').hidden=true;
    if(!$('combatHud').hidden)$('statusDetailsBtn').focus();
  }
  // Le MISS apparaît sur la carte de la cible, quelle que soit la cause :
  // échec du jet de précision, esquive normale ou intangibilité.
  function combatMissFeedback(details){
    return {
      playerMiss:!!(details?.enemy?.miss || details?.enemy?.dodged),
      enemyMiss:!!(details?.player?.miss || details?.player?.dodged)
    };
  }
  const FLOATING_TEXT_MS = 1800; // Durée normale ; divisée par quatre pour les impacts AUTO.
  function playBattleFeedback(feedback){
    if(!feedback || STATE.screen!=='play'||STATE.activeTab!=='tour'||document.hidden)return;
    const announce=(cardId,amount,heal=0,miss=false)=>{
      const card=$(cardId);
      if(!card)return;
      const hit=amount>0,healing=!hit && heal>0;
      if(!hit && !healing && !miss)return;
      // Les impacts physiques peuvent se relancer, mais chaque texte flottant
      // conserve sa propre durée, même lorsqu'AUTO lance un nouveau tour.
      clearTimeout(card._impactTimer);
      card.classList.remove('impact-hit','impact-heal');
      if(hit||healing){
        void card.offsetWidth;
        card.classList.add(hit?'impact-hit':'impact-heal');
      }
      const labels=[];
      if(hit||healing){
        const label=mkEl('span',`hit-pop${healing?' is-heal':''}`,hit?`−${amount}`:`+${heal}`);
        label.setAttribute('aria-hidden','true');
        card.append(label);labels.push(label);
      }
      if(miss){
        const label=mkEl('span',`hit-pop is-miss${hit||healing?' is-stacked':''}`,'MISS');
        label.setAttribute('aria-hidden','true');
        card.append(label);labels.push(label);
      }
      const impactSpeed=STATE.slots.get(STATE.currentId)?.data.autoCombat===true?autoSpeed():1;
      for(const label of labels)setTimeout(()=>label.remove(),Math.round(FLOATING_TEXT_MS/impactSpeed));
      card._impactTimer=setTimeout(()=>{
        card.classList.remove('impact-hit','impact-heal');
        card._impactTimer=null;
      },Math.round(850/impactSpeed));
    };
    announce('playerCombatCard',feedback.playerLost,feedback.playerHeal||0,feedback.playerMiss);
    announce('enemyCombatCard',feedback.enemyLost,feedback.enemyHeal||0,feedback.enemyMiss);
  }
  function renderCommandMenu(slot){
    const tower=slot.data.tower,event=tower.event;
    const inFight=event?.type==='combat'&&['fighting','awaiting_switch'].includes(event.state);
    const key=inFight?`${slot.id}|${tower.floor}|${event.enemy.id}`:null;
    if(key!==STATE.commandMenuKey||!key||slot.data.autoCombat===true){
      STATE.commandMenu='main';
      STATE.commandMenuKey=key;
    }
    const selected=STATE.commandMenu;
    for(const button of $('combatActionsGrid').querySelectorAll('[data-command-menu]')){
      const menu=button.dataset.commandMenu;
      button.hidden=!(menu===selected||(menu==='submenu'&&selected!=='main'));
    }
    $('commandCombatBtn').disabled=slot.data.autoCombat===true;
    $('commandMiscBtn').disabled=slot.data.autoCombat===true;
  }
  function selectCommandMenu(menu){
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.tower.event?.state!=='fighting'||slot.data.autoCombat===true)return;
    if(!['main','combat','misc'].includes(menu))return;
    STATE.commandMenu=menu;
    renderCommandMenu(slot);
    $(menu==='main'?'commandCombatBtn':'commandReturnBtn').focus();
  }
  function renderTower(slot){
    const tower=slot.data.tower;
    const event=tower.room==='event'?tower.event:null;
    const combatReport=event?.type==='combat' && event.state!=='pending';
    document.querySelector('.game-sidebar-right')?.classList.toggle('is-fighting',!!combatReport);
    const reports=combatReport?COMBAT_UI.readTurnHistory(tower.combat,
      heroName(slot.data.waifus.find(w=>w.id===slot.data.activeWaifuId)),heroName(event.enemy)):[];
    paintTurnReport('turnReport',reports[0]||null);
    paintDesktopTurnReports(reports);
    const buttons=['advanceBtn','openChestBtn','startCombatBtn','chooseFighterBtn','continueBtn'];
    const onFirstFloorRest=tower.floor===1 && !event;
    // À la maison, remplacer le bloc des deux portraits, pas les commandes.
    $('homeCard').hidden=!onFirstFloorRest;
    $('playerCombatCard').hidden=onFirstFloorRest;
    $('enemyCombatCard').hidden=onFirstFloorRest;
    $('quitTowerBtn').hidden=onFirstFloorRest;
    $('shortcutActions').hidden=!onFirstFloorRest;
    if(onFirstFloorRest){
      const available=slot.data.waifus.some(h=>heroAvailable(h,tower));
      const funds=slot.data.food.small;
      $('shortcutWallet').textContent=`🥩 ${funds.toLocaleString('fr-FR')} steaks disponibles · raccourcis payants en steaks${tower.record>1?` · ⚠️ Avancer gratuitement (ou AUTO) efface le record ${tower.record}`:''}`;
      for(const [kind,id] of [['reduced','shortcutReducedBtn'],['record','shortcutRecordBtn']]){
        const button=$(id),plan=SHORTCUTS.plan(tower.record,kind);
        const title=kind==='reduced'?'Reprendre à l’étage n−5':'Reprendre à l’étage n';
        const line=button.querySelector('.shortcut-name'),cost=button.querySelector('.shortcut-cost');
        line.textContent=plan?`↥ Reprendre à l’étage ${plan.target}`:`🔒 ${title}`;
        cost.textContent=plan?`${plan.cost.toLocaleString('fr-FR')} 🥩`:'Non débloqué';
        button.disabled=STATE.actionBusy||!available||!plan||funds<plan.cost;
        button.title=!plan?'Atteins un étage supérieur pour débloquer ce raccourci.':!available?'Soigne au moins une waifu avant de repartir.':funds<plan.cost?`Il te manque ${(plan.cost-funds).toLocaleString('fr-FR')} steaks.`:`Payer ${plan.cost.toLocaleString('fr-FR')} steaks et commencer à l’étage ${plan.target}.`;
      }
    }
    for(const id of buttons){$(id).hidden=true;$(id).disabled=STATE.actionBusy;}
    $('quitTowerBtn').disabled=STATE.actionBusy || STATE.enemyThinking;
    $('actionPanel').classList.remove('combat-mode');
    $('combatActionsGrid').hidden=true;
    renderCommandMenu(slot);
    const autoEnabled=slot.data.autoCombat===true;
    document.body.classList.toggle('belimon-auto-x2',autoEnabled&&autoSpeed()===2);
    document.body.classList.toggle('belimon-auto-x4',autoEnabled&&autoSpeed()===4);
    $('autoSpeedSelect').value=String(autoSpeed());
    $('autoSpeedSelect').disabled=STATE.actionBusy||STATE.enemyThinking;
    const autoButton=$('combatAutoButton');
    autoButton.disabled=STATE.actionBusy || STATE.enemyThinking;
    autoButton.classList.toggle('is-auto',autoEnabled);
    autoButton.setAttribute('aria-pressed',String(autoEnabled));
    $('combatAutoLabel').textContent=autoEnabled?'×'+autoSpeed():'OFF';
    autoButton.title=autoEnabled?'Désactiver AUTO (combat et ascension)':'Activer AUTO ×'+autoSpeed()+' : combat et ascension, sans capture, achat ni changement de waifu';
    const towerAutoButton=$('towerAutoButton');
    towerAutoButton.hidden=(event?.type==='combat' && event.state==='fighting');
    towerAutoButton.disabled=STATE.actionBusy || STATE.enemyThinking || event?.state==='awaiting_switch';
    towerAutoButton.classList.toggle('is-auto',autoEnabled);
    towerAutoButton.setAttribute('aria-pressed',String(autoEnabled));
    $('towerAutoLabel').textContent=autoEnabled?'×'+autoSpeed():'OFF';
    towerAutoButton.title=autoEnabled?'Désactiver AUTO':'Activer AUTO ×'+autoSpeed()+' : avancer, combattre et continuer sans achats ni captures';
    const hero=slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId);
    const turn=(tower.combat?.turn??0)+1;
    const effect=COMBAT.normalizeEffects(tower.combat?.effects,turn).player;
    for(const btn of document.querySelectorAll('[data-combat-action]')){
      const action=btn.dataset.combatAction;
      btn.disabled=STATE.actionBusy || STATE.enemyThinking || autoEnabled || (action==='capture'
        ?!(CAPTURE.canAttempt(hero,event?.enemy) && (event?.captureAttempts??0)<3)
        :action==='special'
          ?!COMBAT.canUseSpecial(hero,hero?.energy??0,turn,effect)
          :!COMBAT.canPay(hero?.energy??0,action));
    }
    $('switchFighterBtn').disabled=STATE.actionBusy||STATE.enemyThinking||autoEnabled||event?.state!=='fighting'||!availableReserves(slot.data).length;
    const special=COMBAT.SPECIALS[hero?.classId];
    $('specialActionName').textContent=special?.name||'Spéciale';
    $('specialActionButton').title=special?.description||'';
    const rate=event?.type==='combat'?CAPTURE.chance(event.enemy):0;
    const capturesLeft=Math.max(0,3-(event?.captureAttempts??0));
    $('captureChanceLabel').textContent=`2 ⚡ · ${rate}% · ${capturesLeft}/3`;
    $('captureActionButton').title=`Capturer : ${rate} % de chance · coût : 2 énergie · ${capturesLeft} tentative(s) restante(s) pour cette adversaire`;
    $('enemyThinking').hidden=!(STATE.enemyThinking && !STATE.turnClock?.enemyAction);
    $('actionPanel').classList.toggle('enemy-is-thinking',STATE.enemyThinking && !STATE.turnClock?.enemyAction);
    $('combatTimer').hidden=true;
    if(event?.type==='combat' && event.state==='fighting')syncTurnClock(slot,autoEnabled);
    else {STATE.turnClock=null;STATE.enemyThinking=false;}

    $('eventRank').textContent='—';
    $('eventRank').classList.add('muted');
    $('eventCombatMeters').hidden=true;
    $('eventWaiting').hidden=false;
    $('eventCardName').textContent='La tour';
    $('actionContext').textContent='Exploration';
    const history=Array.isArray(tower.history)?tower.history:[];
    // Évite de dupliquer la dernière action si elle est déjà affichée en résumé.
    const latestTurn=event?.type==='combat' && event.state==='fighting' && tower.combat?.lastMessage
      ?`Tour ${tower.combat.turn} : ${tower.combat.lastMessage}`:null;
    const journalHistory=latestTurn && history[0]===latestTurn?history.slice(1):history;
    $('logTop').textContent=journalHistory[0]||'Ton aventure commence dans la salle de repos.';
    $('logBottom').textContent=journalHistory[1]||'Explore à ton rythme.';
    if(!event){
      const activeHero=slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId);
      const anyAvailable=slot.data.waifus.some(h=>heroAvailable(h,tower));
      setEventIcon('🏰','Salle de repos');
      $('eventFrame').setAttribute('aria-label','Salle de repos');
      $('eventWaitingTitle').textContent='Aucun événement';
      $('eventWaitingMessage').textContent='La tour attend ton prochain pas.';
      $('sideSituation').textContent='Une salle paisible avant la prochaine rencontre.';
      $('sideSituationChip').textContent='🏰 Salle de repos';
      setDesktopJournal(`Salle de repos · Étage ${tower.floor}`,'Avance pour découvrir la prochaine salle.');

      $('advanceBtn').hidden=false;
      $('advanceBtn').disabled=STATE.actionBusy||!anyAvailable;
      if(!anyAvailable){$('sideSituation').textContent='Aucune waifu valide. Retourne à l’hôpital de l’étage 1.';
        setDesktopJournal('🏥 Soins nécessaires','Toutes tes waifus sont KO ou hospitalisées. Retourne à l’hôpital.');
        }
    } else if(event.type==='combat'){
      const enemy=event.enemy,cls=classMap.get(enemy.classId);
      $('eventCardName').textContent=cls.name;
      $('eventRank').textContent=`Niv. ${enemy.level}`;
      $('eventRank').classList.remove('muted');
      $('eventIconContent').hidden=true;
      $('eventEnemyPortrait').hidden=false;
      if($('eventEnemyPortrait').getAttribute('src')!==heroPortrait(enemy))$('eventEnemyPortrait').src=heroPortrait(enemy);
      $('eventEnemyPortrait').alt=`Adversaire : ${cls.name}, niveau ${enemy.level}`;
      window.BellymonIdle?.set('eventEnemyPortrait',enemy.classId,enemy.hp>0);
      $('eventFrame').classList.remove('event-placeholder');
      $('eventFrame').setAttribute('aria-label','Waifu adverse');
      $('eventWaiting').hidden=true;
      $('eventCombatMeters').hidden=false;
      $('enemyHpText').textContent=`${enemy.hp} / ${enemy.maxHp}`;
      $('enemyHpFill').style.width=`${100*enemy.hp/Math.max(1,enemy.maxHp)}%`;
      $('enemyEnergyText').textContent=`${enemy.energy} / 100`;
      $('enemyEnergyFill').style.width=`${enemy.energy}%`;
      $('sideSituation').textContent=event.state==='pending'?'Waifu adverse repérée.':event.state==='won'?'Adversaire vaincue.':event.state==='captured'?'Waifu capturée !':'Combat en cours.';
      $('sideSituationChip').textContent=`⚔️ Combat · Niveau ${enemy.level}`;
      if(event.state==='pending'){
        $('actionContext').textContent='Choix de la combattante';
        setDesktopJournal(`⚔️ ${cls.name} · Niveau ${enemy.level}`,heroAvailable(hero,tower)
          ?'Choisis ta waifu avant le combat : elle compte pour la première des 3 combattantes autorisées.'
          :'Ta waifu est blessée : choisis une combattante disponible dans ta collection.');

        $('startCombatBtn').hidden=false;
        $('startCombatBtn').disabled=STATE.actionBusy || !heroAvailable(hero,tower);
        $('chooseFighterBtn').hidden=false;
      }else if(event.state==='awaiting_switch'){
        $('actionContext').textContent='Relais obligatoire';
        setDesktopJournal('💀 Waifu KO !','Choisis une autre waifu disponible pour poursuivre le combat. Le chrono est arrêté.');

        $('sideSituation').textContent='Ton personnage est KO. L’adversaire conserve ses PV, son énergie et ses malus.';
      }else if(event.state==='captured'){
        const captured=slot.data.waifus.find(w=>w.id===event.capturedWaifuId);
        $('actionContext').textContent='Capture réussie';
        setDesktopJournal('🎯 CAPTURE RÉUSSIE !',captured
          ?`${classMap.get(captured.classId).name} · Niveau ${captured.level} — ajoutée à ta collection !`
          :'Une nouvelle waifu rejoint ta collection.');

        $('continueBtn').hidden=false;
      }else if(event.state==='won'){
        $('actionContext').textContent='Victoire';
        setDesktopJournal('🏆 VICTOIRE !',event.reward?rewardLine(event.reward):tower.combat?.lastMessage||'Adversaire vaincue.');

        $('continueBtn').hidden=false;
      }else{
        $('actionContext').textContent=`Tour ${tower.combat?.turn+1||1} · ${autoEnabled?'Combat AUTO':'Combat manuel'}`;
        // Les deux panneaux sous les commandes portent le détail du tour, sur PC et téléphone.
        setDesktopJournal('Combat en cours.','Le compte rendu du dernier tour est affiché sous les commandes.');

        $('actionPanel').classList.add('combat-mode');
        $('combatActionsGrid').hidden=false;
        $('combatTimer').hidden=autoEnabled;
        if(!autoEnabled)paintClock();
      }
    } else {
      const opened=event.state==='opened';
      const trapped=opened && event.type==='trap';
      setEventIcon(opened?(trapped?'💀':'🎁'):'🎁',opened?(trapped?'Piège découvert':'Coffre ouvert'):'Coffre mystérieux');
      $('eventFrame').setAttribute('aria-label',opened?(trapped?'Coffre piégé révélé':'Coffre ouvert'):'Coffre mystérieux');
      $('eventWaitingTitle').textContent=opened?(trapped?'Piège !':'Coffre ouvert'):'Un coffre !';
      $('eventWaitingMessage').textContent=opened?(trapped?(event.trapType?TRAPS.TYPES[event.trapType].description+' · 2 prochains étages.':'Piège découvert.'):event.reward?rewardLine(event.reward):'Le coffre a été ouvert.'):'Son contenu est inconnu...';
      $('sideSituation').textContent=opened?(trapped?'Un piège était caché dans ce coffre.':'Un coffre a été ouvert.'):'Impossible de savoir ce que contient ce coffre.';
      $('sideSituationChip').textContent=opened?(trapped?'☠️ Piège révélé':'🎁 Coffre ouvert'):'🎁 Coffre mystérieux';
      $('actionContext').textContent=opened?'Événement terminé':'Ouverture automatique';
      setDesktopJournal(opened?(trapped?'☠️ Coffre piégé !':'🎁 Coffre découvert'):'🎁 Coffre trouvé',
        opened?(trapped?(event.trapType?TRAPS.TYPES[event.trapType].description+' sur toutes tes waifus, pendant les 2 prochains étages.':'Ce coffre contenait un piège.')
          :event.reward?rewardLine(event.reward):'Le coffre a été ouvert.')
          :'Le coffre s’ouvre automatiquement après l’annonce.');

      // Les coffres restent indiscernables avant ouverture ; aucun clic « Ouvrir » n’est nécessaire.
      if(opened)$('continueBtn').hidden=false;
    }
    renderCombatHUD(slot);
  }

  function closeAnnouncement(){
    clearTimeout(STATE.announcementTimer);
    STATE.announcementTimer=null;
    const wasVisible=!$('eventAnnouncement').hidden;
    $('eventAnnouncement').hidden=true;
    const next=STATE.announcementCallback;
    STATE.announcementCallback=null;
    if(wasVisible && typeof next==='function')next();
  }
  function announceEvent(icon,title,subtitle,callback=null){
    closeAnnouncement();
    $('announcementIcon').textContent=icon;
    $('announcementTitle').textContent=title;
    $('announcementSubtitle').textContent=subtitle;
    STATE.announcementCallback=callback;
    $('eventAnnouncement').hidden=false;
    $('eventAnnouncement').focus();
    STATE.announcementTimer=setTimeout(closeAnnouncement,STATE.slots.get(STATE.currentId)?.data.autoCombat===true
      ?Math.round(EVENT_ANNOUNCEMENT_MS/autoSpeed()):EVENT_ANNOUNCEMENT_MS);
    // Le rire du piège se joue exclusivement lorsque sa roulette s'arrête.
  }
  const BONUS_NAMES={force:'Force',rapidite:'Rapidité',constitution:'Constitution'};
  const BONUS_ICONS={force:'💪',rapidite:'⚡',constitution:'🛡️'};
  function rewardLine(reward){
    const parts=[];
    if(reward.food.small)parts.push(`🥩 Steak ×${reward.food.small}`);
    if(reward.food.large)parts.push(`🍖 Gigot ×${reward.food.large}`);
    if(reward.potion)parts.push(`🧪 Petite potion ×${reward.potion}`);
    if(reward.bonus)parts.push(`${BONUS_ICONS[reward.bonus]} ${BONUS_NAMES[reward.bonus]} +1 niveau (+2)`);
    return parts.join(' · ') || 'Aucun objet';
  }
  function renderRewardItems(reward){
    const grid=$('resultLootItems');grid.replaceChildren();
    const items=[];
    if(reward.food.small)items.push({icon:'🥩',name:'Steak',value:`×${reward.food.small}`});
    if(reward.food.large)items.push({icon:'🍖',name:'Gigot',value:`×${reward.food.large}`});
    if(reward.potion)items.push({icon:'🧪',name:'Petite potion',value:`×${reward.potion}`});
    if(reward.bonus){
      const slot=STATE.slots.get(STATE.currentId);
      const currentLevel=slot?.data.bonuses?.[reward.bonus];
      const value=Number.isSafeInteger(currentLevel)&&currentLevel>0
        ?`Niveau ${currentLevel} · +${BONUSES.points(currentLevel)} pour toutes`
        :'Niveau +1 · Stat +2';
      items.push({icon:BONUS_ICONS[reward.bonus],name:`Bonus ${BONUS_NAMES[reward.bonus]}`,value});
    }
    for(const item of items){
      const card=mkEl('div','loot-item');
      card.append(mkEl('span','loot-icon',item.icon),mkEl('strong','loot-title',item.name),mkEl('span','loot-quantity',item.value));
      grid.append(card);
    }
    grid.hidden=!items.length;
  }
  function displayResult(icon,title,description,reward=null,reelsOnly=false,turnReport=null){
    MOTION?.cancelResult();
    paintTurnReport('resultTurnReport',turnReport);
    $('capturedPortrait').hidden=true;
    $('capturedPortrait').removeAttribute('src');
    $('eventResultIcon').textContent=icon;
    // V16.1.1 : pas de 🎁 décoratif au-dessus des butins : le titre / la
    // présentation animée suffisent. Les symboles des pièges et captures restent.
    $('eventResultIcon').hidden=(icon==='🎁');
    $('eventResultTitle').textContent=title;
    $('eventResultText').textContent=description;
    $('eventResultClose').textContent=reward?'RÉCUPÉRER ✓':'OK';
    if(reward && !reelsOnly)renderRewardItems(reward);
    else {$('resultLootItems').replaceChildren();$('resultLootItems').hidden=true;}
    $('eventResultOverlay').hidden=false;
    $('eventResultClose').focus();
  }
  function showPendingReward(){
    const slot=STATE.slots.get(STATE.currentId);
    if(STATE.screen!=='play'||!slot||!$('eventResultOverlay').hidden||!$('eventAnnouncement').hidden)return;
    const event=slot.data.tower.event;
    if(event?.type==='trap' && event.state==='opened' && event.trapType && !event.trapAcknowledged){
      const def=TRAPS.TYPES[event.trapType];
      displayResult('☠️','COFFRE PIÉGÉ !',`${def.icon} ${def.description} sur toutes tes waifus pendant les 2 prochains étages.`);
      MOTION?.playResult({kind:'trap',trapType:event.trapType,auto:slot.data.autoCombat});
      return;
    }
    if(event?.state==='captured' && !event.captureAcknowledged){
      const captured=slot.data.waifus.find(w=>w.id===event.capturedWaifuId);
      if(captured){
        displayResult('🎯','CAPTURE RÉUSSIE !',
          `${classMap.get(captured.classId).name} · Niveau ${captured.level} rejoint ta collection !`);
        $('capturedPortrait').src=heroPortrait(captured);
        $('capturedPortrait').alt=`Waifu capturée : ${classMap.get(captured.classId).name}`;
        $('capturedPortrait').hidden=false;
        MOTION?.playResult({kind:'capture',auto:slot.data.autoCombat});
      }
      return;
    }
    if(event?.reward && !event.rewardAcknowledged &&
      (event.type==='combat'?event.state==='won':event.state==='opened')){
      displayResult('🎁',event.type==='combat'?'BUTIN DE VICTOIRE':'COFFRE OUVERT',
        event.type==='combat'?'Récompenses ajoutées à ta partie !':'',event.reward,event.type==='chest');
      MOTION?.playResult({kind:event.type==='combat'?'victory':'chest',reward:event.reward,auto:slot.data.autoCombat});
    }
  }
  async function closeEventResult(){
    const overlay=$('eventResultOverlay');
    if(overlay.hidden || MOTION?.isBusy())return;
    const slot=STATE.slots.get(STATE.currentId);
    const event=slot?.data.tower.event;
    if(event?.type==='trap' && event.state==='opened' && event.trapType && !event.trapAcknowledged){
      const ok=await commitBattle(data=>{
        if(data.tower.event?.type==='trap' && data.tower.event.state==='opened')data.tower.event.trapAcknowledged=true;
      });
      if(!ok)return;
    }else if(event?.state==='captured' && !event.captureAcknowledged){
      const ok=await commitBattle(data=>{
        const current=data.tower.event;
        if(current?.state==='captured')current.captureAcknowledged=true;
      });
      if(!ok)return;
    }else if(event?.reward && !event.rewardAcknowledged){
      // Le butin a déjà été accordé dans la même transaction que la victoire/l'ouverture.
      // Ici on mémorise seulement que le joueur a lu sa récompense.
      const ok=await commitBattle(data=>{
        const current=data.tower.event;
        if(current?.reward && !current.rewardAcknowledged)current.rewardAcknowledged=true;
      });
      if(!ok)return;
    }
    overlay.hidden=true;
    MOTION?.cancelResult();
    const next=$('continueBtn').hidden?$('advanceBtn'):$('continueBtn');
    if(!next.hidden)next.focus();
  }
  async function commitTower(mutator){
    if(STATE.actionBusy)return false;
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot)return false;
    STATE.actionBusy=true;
    try{
      const updated=clone(slot);
      HOSPITAL.ensure(updated.data);
      mutator(updated.data.tower);
      updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
      await saveSlot(updated);
      renderGame();
      return true;
    }catch(err){console.error('Écriture progression :',err);showToast(err.message===SAVE_CONFLICT?'⚠ Modifiée dans un autre onglet : actualise le jeu.':'⚠ Progression non enregistrée : réessaye.');return false;}
    finally{STATE.actionBusy=false;const current=STATE.slots.get(STATE.currentId);if(current){renderTower(current);if(STATE.activeTab==='renaissance')renderRenaissance(current);}}
  }
  async function commitBattle(mutator){
    if(STATE.actionBusy)return false;
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot)return false;
    STATE.actionBusy=true;
    try{
      const updated=clone(slot);
      HOSPITAL.ensure(updated.data);
      mutator(updated.data);
      updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
      await saveSlot(updated);
      renderGame();return true;
    }catch(err){console.error('Enregistrement du combat :',err);showToast(err.message===SAVE_CONFLICT?'⚠ Modifiée dans un autre onglet : actualise le jeu.':'⚠ Combat non enregistré : réessaye.');return false;}
    finally{STATE.actionBusy=false;const current=STATE.slots.get(STATE.currentId);if(current)renderGame();}
  }
  function fightKey(slot){
    const tower=slot.data.tower;
    // L'identité du tour dépend du duel et de son numéro, pas de la combattante.
    // Les relais gratuits gardent l'échéance et la décision adverse déjà prises.
    return `${slot.id}|${tower.floor}|${tower.event?.enemy?.id}|${tower.combat?.turn}`;
  }
  // Deux décisions indépendantes démarrent au début du même tour :
  // l'IA ne commence PAS à réfléchir quand le joueur clique.
  // Le joueur et l'IA partagent la même échéance de 15 secondes.
  function setEnemyThinking(thinking){
    STATE.enemyThinking=thinking;
    const pending=thinking && !STATE.turnClock?.enemyAction;
    $('enemyThinking').hidden=!pending;
    $('actionPanel').classList.toggle('enemy-is-thinking',pending);
    const slot=STATE.slots.get(STATE.currentId);
    if(slot && STATE.screen==='play')renderTower(slot);
  }
  function sameCombatTurn(slot,key){
    return !!slot && STATE.screen==='play' && fightKey(slot)===key &&
      slot.data.tower.event?.type==='combat' && slot.data.tower.event.state==='fighting';
  }
  function syncTurnClock(slot,auto=slot.data.autoCombat===true){
    const key=fightKey(slot);
    if(STATE.turnClock?.key===key)return;
    const now=Date.now();
    const thinkMs=auto
      ?autoEnemyMinMs()+Math.floor(Math.random()*autoEnemySpanMs())
      :ENEMY_DECISION_MIN_MS+Math.floor(Math.random()*ENEMY_DECISION_SPAN_MS);
    STATE.turnClock={key,remainingMs:TURN_SECONDS*1000,deadline:now+TURN_SECONDS*1000,
      enemyRemainingMs:thinkMs,enemyDecisionAt:now+thinkMs,enemyAction:null,playerAction:null,resolving:false};
    STATE.enemyThinking=false;
  }
  function pauseDecisions(clock,now){
    if(clock.deadline!==null){
      clock.remainingMs=Math.max(0,clock.deadline-now);
      clock.deadline=null;
    }
    if(clock.enemyDecisionAt!==null){
      clock.enemyRemainingMs=Math.max(0,clock.enemyDecisionAt-now);
      clock.enemyDecisionAt=null;
    }
  }
  function resumeDecisions(clock,now){
    if(clock.deadline===null)clock.deadline=now+clock.remainingMs;
    if(clock.enemyAction===null && clock.enemyDecisionAt===null)
      clock.enemyDecisionAt=now+clock.enemyRemainingMs;
  }
  function decideEnemyAction(slot,clock){
    if(clock.enemyAction!==null)return;
    const combat=slot.data.tower.combat;
    const enemy=slot.data.tower.event.enemy;
    const turn=combat.turn+1;
    const effect=COMBAT.normalizeEffects(combat.effects,turn).enemy;
    clock.enemyAction=COMBAT.chooseEnemyAction(enemy.energy,Math.random,enemy,turn,effect);
    clock.enemyDecisionAt=null;
    clock.enemyRemainingMs=0;
  }
  function queueCombatAction(action,automated=false){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || !sameCombatTurn(slot,fightKey(slot)) || STATE.actionBusy || STATE.enemyThinking ||
       !$('fighterOverlay').hidden || (slot.data.autoCombat===true&&!automated))return;
    const hero=slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId);
    const turn=slot.data.tower.combat.turn+1;
    const effects=COMBAT.normalizeEffects(slot.data.tower.combat.effects,turn);
    const valid=action==='capture'?(CAPTURE.canAttempt(hero,slot.data.tower.event.enemy) && (slot.data.tower.event.captureAttempts??0)<3)
      :action==='special'?COMBAT.canUseSpecial(hero,hero?.energy??0,turn,effects.player)
      :COMBAT.canPay(hero?.energy??0,action);
    if(!valid){showToast(action==='capture' && (slot.data.tower.event.captureAttempts??0)>=3?'🎯 Les 3 tentatives de capture sont épuisées pour cette adversaire.':'⚡ Action impossible : énergie ou compétence indisponible.');return;}
    syncTurnClock(slot);
    const clock=STATE.turnClock;
    // Le clic ne prolonge jamais les 15 secondes : délai expiré => action sautée.
    const expired=clock.deadline===null?clock.remainingMs<=0:Date.now()>=clock.deadline;
    clock.playerAction=(!automated && expired)?'idle':action;
    setEnemyThinking(true);
    // Si l'IA a déjà décidé pendant que le joueur réfléchissait, résolution immédiate.
    if(clock.enemyAction!==null)resolveQueuedTurn().catch(e=>console.error('Résolution du tour :',e));
  }
  async function resolveQueuedTurn(){
    const clock=STATE.turnClock;
    const slot=STATE.slots.get(STATE.currentId);
    if(!clock || clock.resolving || !slot || !sameCombatTurn(slot,clock.key) ||
       clock.playerAction===null || clock.enemyAction===null || STATE.actionBusy)return;
    clock.resolving=true;
    let action=clock.playerAction;
    const aiAction=clock.enemyAction;
    // Le Siphon peut retirer de l'énergie pendant l'attente de l'IA.
    // Une action devenue impayable ne doit pas bloquer le tour : la waifu
    // se défend à la place, avec un avertissement visible.
    if(action!=='idle' && action!=='defend'){
      const hero=slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId);
      const effects=COMBAT.normalizeEffects(slot.data.tower.combat.effects,slot.data.tower.combat.turn+1);
      const available=action==='capture'
        ?(CAPTURE.canAttempt(hero,slot.data.tower.event.enemy) && (slot.data.tower.event.captureAttempts??0)<3)
        :action==='special'
          ?COMBAT.canUseSpecial(hero,hero?.energy??0,slot.data.tower.combat.turn+1,effects.player)
          :COMBAT.canPay(hero?.energy??0,action);
      if(!available){action='defend';showToast('⚡ Action indisponible (énergie ou recharge). Ta waifu se défend.');}
    }
    try{
      if(action==='capture')await resolveCaptureAction(aiAction);
      else await resolveCombatAction(action,aiAction);
    }finally{
      // Si une sauvegarde échoue, libérer le tour pour permettre de réessayer.
      if(STATE.turnClock===clock){STATE.turnClock=null;setEnemyThinking(false);}
    }
  }
  function paintClock(){
    const clock=STATE.turnClock;
    const remain=clock?(clock.deadline===null?clock.remainingMs:Math.max(0,clock.deadline-Date.now())):TURN_SECONDS*1000;
    for(const id of ['combatTimer','fighterTurnTimer']){
      $(id).textContent=`⏱ ${Math.max(0,Math.ceil(remain/1000))} s`;
      $(id).classList.toggle('urgent',remain<=5000);
    }
  }
  function isCombatVisible(){
    const slot=STATE.slots.get(STATE.currentId);
    const ev=slot?.data.tower.event;
    return !!(slot && STATE.screen==='play' && STATE.activeTab==='tour' && !document.hidden && ev?.type==='combat' &&
      // Le sélecteur de relais volontaire fait partie du tour manuel :
      // son ouverture ne suspend ni le chrono ni les effets des combattantes.
      ev.state==='fighting' && $('confirmOverlay').hidden && $('waifuDetailOverlay').hidden &&
      $('portraitOverlay').hidden && $('effectsOverlay').hidden && $('eventResultOverlay').hidden && $('eventAnnouncement').hidden);
  }
  // Les onglets cachés et les fenêtres modales suspendent ENSEMBLE les deux
  // décisions et la durée du tour ; rien ne se déroule hors écran.
  async function liveCombatTick(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot?.data.tower.combat || slot.data.tower.event?.state!=='fighting'){
      STATE.turnClock=null;STATE.autoNextAt=0;STATE.autoStallNotified=false;return;
    }
    const autoEnabled=slot.data.autoCombat===true;
    if(!STATE.turnClock)syncTurnClock(slot,autoEnabled);
    const active=isCombatVisible();
    if(!active){
      STATE.autoNextAt=0;
      if(STATE.turnClock)pauseDecisions(STATE.turnClock,Date.now());
      // Pas de siphon ni de malédiction chronométrée hors de la vue combat :
      // une fenêtre modale, un onglet caché ou le menu suspendent l'horloge.
      if(!STATE.actionBusy && !STATE.liveTickBusy){
        RELAY.resetTimers(slot.data);
      }
      return;
    }
    const now=Date.now();
    resumeDecisions(STATE.turnClock,now);
    if(!autoEnabled)paintClock();
    if(STATE.actionBusy || STATE.liveTickBusy || STATE.turnClock.resolving)return;
    // La décision de l'ennemie arrive selon son propre délai, indépendant du clic.
    if(STATE.turnClock.enemyAction===null && now>=STATE.turnClock.enemyDecisionAt){
      decideEnemyAction(slot,STATE.turnClock);
      if(STATE.turnClock.playerAction!==null){
        // Les boutons restent bloqués jusqu'à l'enregistrement du tour.
        // Le spinner disparaît car enemyAction est désormais connu.
        renderTower(slot);
        await resolveQueuedTurn();
        return;
      }
    }
    if(RELAY.timedTickDue(slot.data,now)){
      STATE.liveTickBusy=true;
      try{
        const tickAt=Date.now(),interval=autoEnabled?1000/autoSpeed():1000;
        // Une Restauration inversée peut provoquer un KO entre deux actions.
        // Prévisualiser le tic sur une copie ; ne jamais sauvegarder un duel
        // « fighting » avec une adversaire KO (ni exécuter une action en plus).
        const preview=clone(slot.data);
        RELAY.tickAll(preview,tickAt,preview.tower.combat.turn+1,interval);
        const activeHero=preview.waifus.find(h=>h.id===preview.activeWaifuId);
        if(activeHero.hp===0||preview.tower.event.enemy.hp===0){
          closeFighterPicker();
          await resolveCombatAction('idle','idle',{tickAt,interval});
          return;
        }
        await commitBattle(data=>{
          RELAY.tickAll(data,tickAt,data.tower.combat.turn+1,interval);
        });
      }finally{STATE.liveTickBusy=false;}
    }
    if(autoEnabled){
      if(STATE.actionBusy || STATE.liveTickBusy || STATE.turnClock?.playerAction!==null)return;
      const hero=slot.data.waifus.find(w=>w.id===slot.data.activeWaifuId);
      const enemy=slot.data.tower.event.enemy;
      // À 0 EN, AUTO se défend ; la fatigue réciproque évite les impasses.
      STATE.autoStallNotified=false;
      if(!STATE.autoNextAt)STATE.autoNextAt=Date.now()+autoIntervalMs();
      if(Date.now()>=STATE.autoNextAt){
        STATE.autoNextAt=Date.now()+autoIntervalMs();
        const move=AUTO.chooseAction(hero,enemy,slot.data.tower.combat.turn+1,slot.data.tower.combat.effects,Math.random);
        if(move)await takeCombatAction(move,true);
      }
      return;
    }
    if(STATE.turnClock && STATE.turnClock.deadline!==null && Date.now()>=STATE.turnClock.deadline && !STATE.actionBusy){
      // Les deux partagent les 15 s : si le joueur n'a rien choisi, il passe son tour.
      // L'IA doit impérativement avoir choisi au plus tard à cette échéance.
      if(STATE.turnClock.enemyAction===null)decideEnemyAction(slot,STATE.turnClock);
      if(STATE.turnClock.playerAction===null){
        closeFighterPicker();
        STATE.turnClock.playerAction='idle';
        setEnemyThinking(true);
      }
      await resolveQueuedTurn();
    }
  }

  // Réglage local, sans nouvelle sauvegarde pendant un tour de combat.
  function changeAutoSpeed(event){
    const selected=AUTO.setSpeed(event.target.value);
    STATE.autoNextAt=0;
    STATE.autoTowerNextAt=Date.now()+autoTowerIntervalMs();
    STATE.autoRewardSeenAt=0;
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.autoCombat===true && STATE.turnClock &&
       STATE.turnClock.playerAction===null && STATE.turnClock.enemyAction===null &&
       !STATE.turnClock.resolving && !STATE.actionBusy && !STATE.enemyThinking){
      STATE.turnClock=null;
    }
    if(slot)renderTower(slot);
    showToast('🤖 Vitesse AUTO réglée sur ×'+selected+'.');
  }

  // AUTO est un mode unique pour le combat et la progression entre les salles.
  // Il n'achète jamais de raccourci et ne tente jamais de capture.
  async function toggleAutoCombat(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || STATE.screen!=='play' || STATE.actionBusy || STATE.enemyThinking ||
       !$('fighterOverlay').hidden || slot.data.tower.event?.state==='awaiting_switch')return;
    const enabled=slot.data.autoCombat!==true;
    const saved=await commitBattle(data=>{
      data.autoCombat=enabled;
      // Changement de vitesse pendant un combat : repartir sur le bon
      // délai pour les effets en secondes sans annuler leurs malus.
      if(data.tower.event?.state==='fighting'){
        RELAY.resetTimers(data);
      }
    });
    if(saved){
      STATE.turnClock=null;
      STATE.autoNextAt=0;
      STATE.autoTowerNextAt=Date.now()+autoTowerIntervalMs();
      STATE.autoRewardSeenAt=0;
      STATE.autoStallNotified=false;
      renderGame();
      showToast(enabled?'🤖 AUTO ×'+autoSpeed()+' activé : ascension et combats, sans capture ni achat.':'🤖 AUTO désactivé : vitesse normale.');
    }
  }

  // Le même ticker qui orchestre les combats orchestre l'exploration.
  // Une seule transition enregistrée à la fois, uniquement si la tour est visible.
  async function liveAutoTowerTick(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || slot.data.autoCombat!==true || STATE.screen!=='play' || STATE.activeTab!=='tour' ||
       document.hidden || STATE.actionBusy || STATE.autoTowerBusy || STATE.enemyThinking)return;
    const tower=slot.data.tower,ev=tower.event;
    if(ev?.type==='combat' && ev.state==='fighting')return;
    if(ev?.state==='awaiting_switch'){
      // Le relais reste un choix du joueur : on coupe AUTO pour éviter une impasse.
      STATE.autoTowerBusy=true;
      try{
        const ok=await commitBattle(data=>{data.autoCombat=false;});
        if(ok)showToast('🤖 AUTO arrêté : choisis une waifu pour le relais.');
      }finally{STATE.autoTowerBusy=false;}
      return;
    }
    // Une fenêtre de confirmation, les fiches, le menu ou l'annonce d'un événement
    // suspendent AUTO. Les résultats de butin sont les seules fenêtres auto-fermées.
    const blocking=['confirmOverlay','fighterOverlay','waifuDetailOverlay','portraitOverlay',
      'effectsOverlay','renameHeroOverlay','audioOverlay','eventAnnouncement','relayOverlay'];
    if(blocking.some(id=>!$(id).hidden))return;
    const resultOverlay=$('eventResultOverlay');
    if(!resultOverlay.hidden){
      if(MOTION?.isBusy())return; // AUTO attend la fin de la roulette, sans sauter son résultat.
      if(!STATE.autoRewardSeenAt)STATE.autoRewardSeenAt=Date.now();
      if(Date.now()-STATE.autoRewardSeenAt<autoRewardPauseMs())return;
      STATE.autoTowerBusy=true;
      try{await closeEventResult();}
      finally{STATE.autoTowerBusy=false;STATE.autoRewardSeenAt=0;STATE.autoTowerNextAt=Date.now()+autoTowerIntervalMs();}
      return;
    }
    STATE.autoRewardSeenAt=0;
    if(Date.now()<STATE.autoTowerNextAt)return;
    STATE.autoTowerBusy=true;
    try{
      if(tower.room==='rest'){
        if(!slot.data.waifus.some(hero=>heroAvailable(hero,tower))){
          const ok=await commitBattle(data=>{data.autoCombat=false;});
          if(ok)showToast('🏥 AUTO arrêté : aucune waifu disponible.');
        }else await advanceInTower();
      }else if(tower.room==='event' && ev){
        if(ev.type==='combat' && ev.state==='pending'){
          const hero=slot.data.waifus.find(w=>w.id===slot.data.activeWaifuId);
          if(heroAvailable(hero,tower))await startCombat();
          else{
            const ok=await commitBattle(data=>{data.autoCombat=false;});
            if(ok)showToast('🤖 AUTO arrêté : sélectionne une combattante disponible.');
          }
        }else if(['chest','trap'].includes(ev.type) && ev.state==='pending')await openChest();
        else if((ev.type==='combat' && ['won','captured'].includes(ev.state)) ||
                (['chest','trap'].includes(ev.type) && ev.state==='opened')){
          // Un résultat non acquitté déclenche normalement sa fenêtre au rendu ;
          // ne jamais passer à l'étage suivant avant de l'avoir affiché.
          if((ev.reward && !ev.rewardAcknowledged) ||
             (ev.type==='trap' && ev.trapType && !ev.trapAcknowledged) ||
             (ev.state==='captured' && !ev.captureAcknowledged)){
            showPendingReward();
          }else await finishCurrentEvent();
        }
      }
    }finally{
      STATE.autoTowerBusy=false;
      STATE.autoTowerNextAt=Date.now()+autoTowerIntervalMs();
    }
  }

  async function startCombat(){
    const slot=STATE.slots.get(STATE.currentId);
    const ev=slot?.data.tower.event;
    if(slot?.data.tower.room!=='event'||ev?.type!=='combat'||ev.state!=='pending')return;
    const hero=slot.data.waifus.find(h=>h.id===slot.data.activeWaifuId);
    if(!heroAvailable(hero,slot.data.tower)){showToast('Choisis une waifu disponible dans Collection.');return;}
    const started=await commitBattle(data=>{
      data.tower.event.state='fighting';
      data.tower.combat={turn:0,lastMessage:'Le combat commence ! Choisis ton action.',effects:COMBAT.normalizeEffects(),knockedOutIds:[],usedHeroIds:[data.activeWaifuId],reserveEffects:[]};
      appendTowerHistory(data.tower,'Combat engagé : '+classMap.get(data.tower.event.enemy.classId).name+'.');
    });
    if(started)AUDIO.playEffect('start');
  }
  // V16.1.5 : uniquement de l'ambiance. Aucun impact sur la force, les PV
  // ou les probabilités. Les combats expéditifs ne déclenchent pas la fanfare.
  function victorySoundFor(combat,hero){
    const turns=Math.max(0,Number(combat?.turn)||0);
    const knocked=Array.isArray(combat?.knockedOutIds)?combat.knockedOutIds.length:0;
    const remaining=Number(hero?.hp)||0;
    const maximum=Math.max(1,Number(hero?.maxHp)||1);
    const danger=remaining/maximum<=.25;
    return (turns>=7 || knocked>=2 || (turns>=4 && (knocked>=1||danger)))
      ?'victory':'victoryBrief';
  }
  function takeCombatAction(action,automated=false){queueCombatAction(action,automated);}
  function finishRelayTurn(data,result){
    // If the fight ended, only expire reserve effects; do not tick poison
    // after the target is gone. A KO on the active side can still allow relay.
    const events=RELAY.finishTurn(data,data.tower.combat.turn,result.enemy.hp>0);
    for(const entry of events){
      const owner=data.waifus.find(h=>h.id===entry.heroId);
      result.reports.player.push(`☠️ Intoxication : ${heroName(owner)} perd ${entry.damage} PV en réserve.`);
      if(entry.ko){
        const knocked=data.tower.combat.knockedOutIds||(data.tower.combat.knockedOutIds=[]);
        if(!knocked.includes(entry.heroId))knocked.push(entry.heroId);
        result.reports.player.push(`${heroName(owner)} est KO en réserve !`);
      }
    }
    if(events.length)result.summary=[result.reports.player.join(' '),result.reports.enemy.join(' ')].filter(Boolean).join('\n');
    // Simultaneous poison KO: a remaining eligible relay wins the duel.
    if(result.enemy.hp===0&&result.player.hp===0&&availableReserves(data).length)result.result='won';
  }
  async function resolveCombatAction(action,aiAction,timedTick=null){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || slot.data.tower.event?.state!=='fighting')return;
    let outcome='fighting';
    let feedback=null,lastTurnReport=null;
    let ok=false;
    try{
    ok=await commitBattle(data=>{
      const hero=data.waifus.find(h=>h.id===data.activeWaifuId);
      const event=data.tower.event;
      // La combattante actuellement active exécute l'unique action choisie.
      const oldHp=hero.hp,oldEnemyHp=event.enemy.hp;
      let result;
      if(timedTick){
        const turn=data.tower.combat.turn+1;
        const changes=RELAY.tickAll(data,timedTick.tickAt,turn,timedTick.interval);
        const reports={player:[],enemy:[]};
        for(const [side,h,before,name] of [['player',hero,oldHp,'Ta waifu'],['enemy',event.enemy,oldEnemyHp,'L’adversaire']]){
          if(changes.restoration[side]<0)reports[side].push(`Shot de tequila : ${name} perd ${-changes.restoration[side]} PV à cause de Restauration.`);
          if(changes.mutualGaining[side]>0)reports[side].push(`Prise mutuelle : ${name} perd ${changes.mutualGaining[side]} PV par le lien.`);
          if(h.hp===0)reports[side].push(`${name} est KO !`);
        }
        COMBAT.expireEffects(data.tower.combat.effects,turn);
        result={player:{...hero},enemy:{...event.enemy},effects:data.tower.combat.effects,aiAction:'idle',details:{},reports,
          summary:[reports.player.join(' '),reports.enemy.join(' ')].filter(Boolean).join('\n'),
          result:hero.hp===0?'lost':event.enemy.hp===0?'won':'fighting'};
      }else result=COMBAT.resolveTurn(hero,event.enemy,action,data.bonuses,Math.random,{turn:data.tower.combat.turn+1,effects:data.tower.combat.effects,
        enemyAction:aiAction,trapPenalties:TRAPS.penalties(data.tower.activeTraps,data.tower.floor)});
      feedback={playerLost:Math.max(0,oldHp-result.player.hp),enemyLost:Math.max(0,oldEnemyHp-result.enemy.hp),
        playerHeal:Math.max(0,result.player.hp-oldHp),enemyHeal:Math.max(0,result.enemy.hp-oldEnemyHp),
        ...combatMissFeedback(result.details),
        playerVisualAction:result.details?.player?.action||null,
        enemyVisualAction:result.details?.enemy?.action||null};
      hero.hp=result.player.hp;hero.energy=result.player.energy;
      event.enemy.hp=result.enemy.hp;event.enemy.energy=result.enemy.energy;
      data.tower.combat.effects=result.effects;
      data.tower.combat.turn++;
      finishRelayTurn(data,result);
      const summary=result.summary;
      data.tower.combat.lastMessage=summary;
      lastTurnReport=COMBAT_UI.makeTurnReport(result,{turn:data.tower.combat.turn,action,
        playerName:heroName(hero),
        playerClass:hero.classId,enemyName:heroName(event.enemy),enemyClass:event.enemy.classId});
      COMBAT_UI.recordTurnReport(data.tower.combat,lastTurnReport);
      data.tower.combat.lastAction=action;
      data.tower.combat.lastEnemyAction=result.aiAction;
      appendTowerHistory(data.tower,`Tour ${data.tower.combat.turn} : ${summary}`);
      outcome=result.result;
      if(outcome==='won'){
        event.state='won';
        // Attribué UNE SEULE fois, dans la même sauvegarde que la victoire.
        if(!event.reward){
          event.reward=REWARDS.combatReward(event.enemy.level,RENAISSANCE.multiplier(data));
          event.rewardAcknowledged=false;
          REWARDS.grant(data,event.reward);
        }
        // V12.0.18 : blessure persistante même pour les survivantes.
        // Seule l'énergie se recharge ; les KO restent à 0 PV jusqu'à l'hôpital.
        for(const w of data.waifus)w.energy=100;
        data.tower.combat.lastMessage+=' Victoire ! '+rewardLine(event.reward)+'.';
        appendTowerHistory(data.tower,'Butin de combat : '+rewardLine(event.reward));
      }else if(outcome==='lost'){
        const knocked=data.tower.combat.knockedOutIds||(data.tower.combat.knockedOutIds=[]);
        if(!knocked.includes(hero.id))knocked.push(hero.id);
        hero.hp=0;hero.injuredUntil=0;
        if(availableReserves(data).length){
          event.state='awaiting_switch';
          data.tower.combat.lastMessage+=` Choisis ton relais (${combatParticipants(data).length}/${MAX_COMBAT_WAIFUS} engagées).`;
          appendTowerHistory(data.tower,'Waifu KO : relais nécessaire.');
          outcome='switch';
        }else{
          // Après le 3e KO, défaite, même si d'autres waifus attendent en collection.
          const record=data.tower.record;
          const log=`Défaite à l’étage ${data.tower.floor}. Retour à l’étage 1.`;
          data.autoCombat=false; // Une défaite interrompt l'ascension automatique.
          data.tower.floor=1;data.tower.room='rest';data.tower.event=null;
          data.tower.combat=null;data.tower.activeTraps=[];data.tower.record=record;
          for(const w of data.waifus)w.energy=100;
          appendTowerHistory(data.tower,log);
        }
      }
    });
    }finally{
      setEnemyThinking(false);
    }
    if(ok){
      if(action==='light')AUDIO.playEffect('light');
      if(action==='heavy')AUDIO.playEffect('heavy');
      if(action==='special')AUDIO.playEffect('special');
      if(action==='defend')AUDIO.playEffect('defend');
      if(action==='idle')AUDIO.playEffect('miss');
      if(feedback?.playerLost>0 || feedback?.enemyLost>0)AUDIO.playEffect('hit');
      if((STATE.slots.get(STATE.currentId)?.data.tower.combat?.lastMessage||'').includes('CRITIQUE'))AUDIO.playEffect('crit');
      if(outcome==='won'){
        const victorSlot=STATE.slots.get(STATE.currentId);
        const victorCombat=victorSlot?.data.tower.combat;
        const victorHero=victorSlot?.data.waifus.find(w=>w.id===victorSlot.data.activeWaifuId);
        AUDIO.playEffect(victorySoundFor(victorCombat,victorHero));
      }
      if(outcome==='lost')AUDIO.playEffect('defeat');
      playBattleFeedback(feedback);
      const battleSlot=STATE.slots.get(STATE.currentId);
      MOTION?.battle({playerAction:feedback?.playerVisualAction,enemyAction:feedback?.enemyVisualAction,
        playerClass:battleSlot?.data.waifus.find(w=>w.id===battleSlot.data.activeWaifuId)?.classId,
        enemyClass:battleSlot?.data.tower.event?.enemy?.classId,auto:battleSlot?.data.autoCombat});
    }
    if(ok && outcome==='lost'){
      displayResult('💀','DÉFAITE','Les 3 combattantes autorisées ont été mises KO, ou aucun relais n’est disponible. Retour à l’étage 1. Les blessures persistent : utilise l’hôpital pour soigner tes waifus.',null,false,lastTurnReport);
    }
  }


  // La capture est une action de combat : 2 EN, une tentative par tour.
  // En cas d'échec, l'ennemie joue normalement. Aucune nourriture n'est gagnée
  // si la capture réussit, et on ne peut pas capturer une ennemie KO.
  function takeCaptureAction(){queueCombatAction('capture');}
  async function resolveCaptureAction(aiAction){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || slot.data.tower.event?.state!=='fighting')return;
    let outcome='fighting';
    let feedback=null,lastTurnReport=null;
    const ok=await commitBattle(data=>{
      const target=data.tower.event;
      if(!target || target.type!=='combat' || target.state!=='fighting')throw Error('Combat non disponible');
      if((target.captureAttempts??0)>=3)throw Error('Trois tentatives de capture déjà utilisées.');
      const player=data.waifus.find(w=>w.id===data.activeWaifuId);
      const result=CAPTURE.attempt(player,target.enemy,data.bonuses,Math.random,
        {turn:data.tower.combat.turn+1,effects:data.tower.combat.effects,enemyAction:aiAction,
          trapPenalties:TRAPS.penalties(data.tower.activeTraps,data.tower.floor)});
      feedback={playerLost:Math.max(0,player.hp-result.player.hp),enemyLost:Math.max(0,target.enemy.hp-result.enemy.hp),
        playerHeal:Math.max(0,result.player.hp-player.hp),enemyHeal:Math.max(0,result.enemy.hp-target.enemy.hp),
        ...combatMissFeedback(result.details)};
      player.hp=result.player.hp;player.energy=result.player.energy;
      target.enemy.hp=result.enemy.hp;target.enemy.energy=result.enemy.energy;
      data.tower.combat.effects=result.effects;
      data.tower.combat.turn++;
      if(!result.success)finishRelayTurn(data,result);
      data.tower.combat.lastMessage=result.summary;
      lastTurnReport=COMBAT_UI.makeTurnReport(result,{turn:data.tower.combat.turn,action:'capture',
        playerName:heroName(player),playerClass:player.classId,enemyName:heroName(target.enemy),enemyClass:target.enemy.classId});
      COMBAT_UI.recordTurnReport(data.tower.combat,lastTurnReport);
      target.captureAttempts=(target.captureAttempts??0)+1;

      data.tower.combat.lastAction='capture';
      data.tower.combat.lastEnemyAction=result.aiAction;
      appendTowerHistory(data.tower,`Tour ${data.tower.combat.turn} : ${result.summary}`);
      if(!result.success && target.captureAttempts>=3){
        data.tower.combat.lastMessage+=' 🎯 Trois tentatives épuisées : capture impossible sur cette adversaire.';
        lastTurnReport.player.lines.push('🎯 Trois tentatives épuisées : capture impossible sur cette adversaire.');
        appendTowerHistory(data.tower,'🎯 Trois tentatives de capture épuisées pour cette adversaire.');
      }
      outcome=result.result;
      if(result.success){
        // Une nouvelle identité, même niveau et même compétence ; jamais le bonus de tour.
        const enemy=target.enemy;
        const {stats:captiveStats,maxHp}=EVOLUTION.characterStats(enemy.classId,enemy.level);
        const captive={id:makeId(),classId:enemy.classId,level:enemy.level,xp:0,stats:captiveStats,maxHp,
          hp:maxHp,energy:100,injuredUntil:0};
        data.waifus.push(captive);
        target.state='captured';
        target.capturedWaifuId=captive.id;
        target.captureAcknowledged=false;
        // La capture ne guérit personne : les PV restent à leur valeur de fin de combat.
        for(const owned of data.waifus)owned.energy=100;
        appendTowerHistory(data.tower,`${classMap.get(captive.classId).name} capturée — niveau ${captive.level}. Aucun butin de combat.`);
      }else if(outcome==='won'){
        target.state='won';
        if(!target.reward){
          target.reward=REWARDS.combatReward(target.enemy.level,RENAISSANCE.multiplier(data));
          target.rewardAcknowledged=false;
          REWARDS.grant(data,target.reward);
        }
        for(const owned of data.waifus)owned.energy=100;
        data.tower.combat.lastMessage+=' Victoire ! '+rewardLine(target.reward)+'.';
        appendTowerHistory(data.tower,'Butin de combat : '+rewardLine(target.reward));
      }else if(outcome==='lost'){
        const knocked=data.tower.combat.knockedOutIds||(data.tower.combat.knockedOutIds=[]);
        if(!knocked.includes(player.id))knocked.push(player.id);
        player.hp=0;player.injuredUntil=0;
        if(availableReserves(data).length){
          target.state='awaiting_switch';
          data.tower.combat.lastMessage+=` Choisis ton relais (${combatParticipants(data).length}/${MAX_COMBAT_WAIFUS} engagées).`;
          appendTowerHistory(data.tower,'Waifu KO après une capture ratée : relais nécessaire.');
          outcome='switch';
        }else{
          const record=data.tower.record;
          const log=`Défaite à l’étage ${data.tower.floor}. Retour à l’étage 1.`;
          data.autoCombat=false; // Une défaite interrompt l'ascension automatique.
          data.tower.floor=1;data.tower.room='rest';data.tower.event=null;
          data.tower.combat=null;data.tower.activeTraps=[];data.tower.record=record;
          for(const owned of data.waifus)owned.energy=100;
          appendTowerHistory(data.tower,log);
        }
      }
    });
    if(ok){
      AUDIO.playEffect(outcome==='captured'?'capture':'captureFail');
      if(outcome==='won'){
        const victor=STATE.slots.get(STATE.currentId)?.data;
        AUDIO.playEffect(victorySoundFor(victor?.tower.combat,victor?.waifus.find(w=>w.id===victor.activeWaifuId)));
      }
      if(feedback?.playerLost>0)AUDIO.playEffect('hit');
      if(outcome==='lost')AUDIO.playEffect('defeat');
      playBattleFeedback(feedback);
      MOTION?.captureAttempt(outcome==='captured');
    }
    if(ok && outcome==='lost')displayResult('💀','DÉFAITE',
      'Les 3 combattantes autorisées sont KO, ou aucun relais n’est disponible. Retour à l’étage 1 : tes waifus restent blessées et doivent être soignées à l’hôpital.',null,false,lastTurnReport);
  }

  // Choix rapide d'une combattante avant un combat, sans changement de page.
  function openFighterPicker(){
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.tower.event?.type!=='combat'||!['pending','fighting'].includes(slot.data.tower.event.state))return;
    const tactical=slot.data.tower.event.state==='fighting';
    if(tactical && (!canSwitchNow(slot)||!availableReserves(slot.data).length))return;
    $('fighterOverline').textContent=tactical?'🔄 RELAIS VOLONTAIRE':'⚔️ AVANT LE COMBAT';
    $('fighterTitle').textContent=tactical?'Changer de waifu':'Choisir ma waifu';
    $('fighterHelp').textContent=tactical?'Le relais ne consomme ni tour ni énergie. Change autant de fois que tu veux parmi trois combattantes distinctes maximum. Le chrono continue : choisis ensuite ton action.':'Choisis ta combattante avant de lancer le combat. Elle compte comme la première des 3 waifus autorisées pour ce duel. Une waifu blessée ne peut pas être sélectionnée.';
    const grid=$('fighterGrid');grid.replaceChildren();
    for(const waifu of leveledHeroes(tactical?availableReserves(slot.data):slot.data.waifus)){
      const cls=classMap.get(waifu.classId);
      const card=mkEl('button',`fighter-card${waifu.id===slot.data.activeWaifuId?' selected':''}`);
      card.type='button';card.dataset.fighterHeroId=waifu.id;
      const eligible=heroAvailable(waifu,slot.data.tower);
      card.disabled=!eligible;
      const img=mkEl('img');img.src=heroPortrait(waifu);img.alt=cls.name;
      card.append(img,mkEl('strong','',`${cls.icon} ${heroName(waifu)} · ${waifu.level}`),
        mkEl('small','',eligible
          ?`❤️ ${waifu.hp}/${waifu.maxHp} · ⚡ ${waifu.energy}/100`
          :currentHeroStatus(waifu,slot.data.tower)||'Indisponible'));
      if(tactical){
        const used=combatParticipants(slot.data).includes(waifu.id);
        card.append(mkEl('small','',used?'Déjà engagée':'Nouvelle combattante'));
        const stored=RELAY.reserveEffect(slot.data,waifu.id);
        const effects=COMBAT_UI.describe({turn:slot.data.tower.combat.turn,effects:{player:stored}},slot.data.tower.floor,[],{player:waifu}).sides.player;
        if(effects.length){const line=mkEl('small','',effects.map(x=>x.icon+' '+x.label).join(' · '));line.title=effects.map(x=>x.detail).join('\n');card.append(line);}
      }
      card.addEventListener('click',()=>chooseFighter(waifu.id));grid.append(card);
    }
    $('fighterTurnTimer').hidden=!tactical;
    if(tactical)paintClock();
    $('fighterOverlay').hidden=false;
    $('fighterClose').focus();
  }
  function closeFighterPicker(){$('fighterOverlay').hidden=true;$('fighterTurnTimer').hidden=true;}
  function canSwitchNow(slot){
    if(!slot || !sameCombatTurn(slot,fightKey(slot)) || !isCombatVisible() ||
      STATE.actionBusy || STATE.enemyThinking || slot.data.autoCombat===true)return false;
    syncTurnClock(slot);
    const clock=STATE.turnClock,now=Date.now();
    // Une sélection au moment de l'échéance n'intercepte jamais un tour expiré.
    resumeDecisions(clock,now);
    return !clock.resolving && clock.playerAction===null && now<clock.deadline;
  }
  async function chooseFighter(id){
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.tower.event?.state==='fighting'){
      if(!canSwitchNow(slot)||!canEngageRelay(slot.data,id))return;
      const key=fightKey(slot),clock=STATE.turnClock;
      closeFighterPicker();
      let message='';
      // Le relais est une transaction indépendante d'une action de combat.
      // Aucun resolveTurn, tick de fin de tour, coût ou récompense ici.
      const ok=await commitBattle(data=>{
        if(STATE.turnClock!==clock||!sameCombatTurn(STATE.slots.get(STATE.currentId),key)||
          clock.playerAction!==null||clock.resolving||Date.now()>=clock.deadline||
          data.autoCombat===true||!canEngageRelay(data,id))throw Error('Relais impossible : combattante indisponible ou quota atteint.');
        const outgoing=data.waifus.find(h=>h.id===data.activeWaifuId);
        RELAY.switchTo(data,id,heroAvailable,MAX_COMBAT_WAIFUS);
        const incoming=data.waifus.find(h=>h.id===id);
        message=`${heroName(outgoing)} est rappelée. ${heroName(incoming)} prend le relais.`;
        appendTowerHistory(data.tower,message);
      });
      if(ok){AUDIO.playEffect('switch');showToast(message);}
      return;
    }
    if(slot?.data.tower.event?.state!=='pending'||
      !slot.data.waifus.some(w=>w.id===id&&heroAvailable(w,slot.data.tower)))return;
    if(id!==slot.data.activeWaifuId){
      const ok=await commitBattle(data=>{
        if(data.tower.event?.state!=='pending')throw Error('Sélection hors du précombat');
        data.activeWaifuId=id;
      });
      if(!ok)return;
    }
    closeFighterPicker();
    showToast('👩 Combattante sélectionnée !');
  }


  // Relais obligatoire après KO : suspension, sans consommer un tour.
  function renderRelayPicker(){
    const slot=STATE.slots.get(STATE.currentId);
    const waiting=STATE.screen==='play' && slot?.data.tower.event?.state==='awaiting_switch';
    $('relayOverlay').hidden=!waiting;
    if(!waiting)return;
    const holder=$('relayGrid');holder.replaceChildren();
    const reserves=availableReserves(slot.data);
    $('relaySubtitle').textContent=`${combatParticipants(slot.data).length}/${MAX_COMBAT_WAIFUS} combattantes déjà utilisées · ${reserves.length} remplaçante${reserves.length>1?'s':''} disponible${reserves.length>1?'s':''} · adversaire : ${slot.data.tower.event.enemy.hp} PV`;
    for(const hero of leveledHeroes(reserves)){
      const cls=classMap.get(hero.classId);
      const btn=mkEl('button','relay-card');btn.type='button';btn.dataset.relayHeroId=hero.id;
      const img=mkEl('img');img.src=heroPortrait(hero);img.alt=`Portrait de ${cls.name}`;
      btn.append(img,mkEl('strong','',`${cls.icon} ${heroName(hero)}`),
        mkEl('small','',`Niveau ${hero.level} · ❤️ ${hero.hp}/${hero.maxHp} · ⚡ ${hero.energy}/100`));
      btn.addEventListener('click',()=>chooseRelay(hero.id));holder.append(btn);
    }
  }
  async function chooseRelay(heroId){
    const slot=STATE.slots.get(STATE.currentId);
    if(slot?.data.tower.event?.state!=='awaiting_switch' || !canEngageRelay(slot.data,heroId))return;
    const ok=await commitBattle(data=>{
      if(!canEngageRelay(data,heroId))throw Error('Relais impossible : quota de trois combattantes atteint');
      const oldHero=data.waifus.find(w=>w.id===data.activeWaifuId);
      const report=COMBAT_UI.readTurnReport(data.tower.combat,heroName(oldHero),heroName(data.tower.event.enemy));
      RELAY.switchTo(data,heroId,heroAvailable,MAX_COMBAT_WAIFUS);
      const hero=data.waifus.find(w=>w.id===heroId);
      data.tower.combat.lastMessage=`${classMap.get(hero.classId).name} entre dans le combat ! L’adversaire conserve ses dégâts.`;
      report.player.lines.push(`${heroName(hero)} entre dans le combat ! L’adversaire conserve ses dégâts.`);
      data.tower.combat.turnReport=report;
      appendTowerHistory(data.tower,`${classMap.get(hero.classId).name} prend le relais.`);
    });
    if(ok){AUDIO.playEffect('switch');showToast('⚔️ Nouvelle combattante en place !');}
  }

  // Une seule annonce avant d’ouvrir le coffre : récompense OU piège révélé juste après.
  function announceChestThenOpen(){
    announceEvent('🎁','COFFRE','Un coffre mystérieux apparaît !',()=>{void openChest();});
  }

  function requestPaidResume(kind){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot || STATE.actionBusy || slot.data.tower.floor!==1 || slot.data.tower.room!=='rest' || slot.data.tower.event)return;
    const available=slot.data.waifus.some(h=>heroAvailable(h,slot.data.tower));
    if(!available){showToast('🏥 Soigne au moins une waifu avant de repartir.');return;}
    const plan=SHORTCUTS.plan(slot.data.tower.record,kind);
    if(!plan){showToast('🔒 Ce raccourci n’est pas encore débloqué.');return;}
    if(slot.data.food.small<plan.cost){showToast(`🥩 Il te manque ${(plan.cost-slot.data.food.small).toLocaleString('fr-FR')} steaks.`);return;}
    openConfirm('🏰 Reprendre à l’étage '+plan.target+' ?',
      `Ce raccourci coûte ${plan.cost.toLocaleString('fr-FR')} steaks. Il te restera ${(slot.data.food.small-plan.cost).toLocaleString('fr-FR')} steaks. Tu arriveras dans la salle de repos de l’étage ${plan.target}, sans nouvelles récompenses ni soin gratuit. Continuer ?`,
      async()=>{
        const okay=await commitBattle(data=>{
          if(!data.waifus.some(h=>heroAvailable(h,data.tower)))throw Error('Aucune waifu disponible');
          const applied=SHORTCUTS.apply(data,kind);
          appendTowerHistory(data.tower,`Ascenseur : reprise à l’étage ${applied.target} pour ${applied.cost} steaks.`);
        });
        if(okay){STATE.activeTab='tour';renderGame();showToast(`🏰 Étage ${plan.target} atteint · −${plan.cost.toLocaleString('fr-FR')} steaks !`);}
      });
    $('confirmAccept').textContent='Payer et reprendre';
  }
  async function advanceInTower(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||slot.data.tower.room!=='rest')return;
    if(!slot.data.waifus.some(h=>heroAvailable(h,slot.data.tower))){showToast('🏥 Soigne au moins une waifu avant de repartir.');return;}
    const floor=slot.data.tower.floor;
    const event=chooseEvent(floor);
    const okay=await commitTower(tower=>{
      // Avancer gratuitement depuis l'étage 1 démarre une NOUVELLE ascension.
      // Le record historique est abandonné uniquement ici, dans la même
      // transaction sauvegardée que l'événement, jamais lors d'un raccourci.
      if(tower.floor===1 && tower.record>1){
        const previousRecord=tower.record;
        tower.record=1;
        appendTowerHistory(tower,`Nouvelle ascension gratuite : ancien record ${previousRecord} abandonné.`);
      }
      tower.room='event';tower.event=event;tower.combat=null;
      appendTowerHistory(tower,event.type==='combat'?`Étage ${floor} : waifu ennemie rencontrée.`:`Étage ${floor} : coffre découvert.`);
    });
    if(okay){
      if(event.type==='combat')announceEvent('⚔️','COMBAT','Une adversaire apparaît !');
      else announceChestThenOpen();
    }
  }
  async function openChest(){
    const slot=STATE.slots.get(STATE.currentId);
    const event=slot?.data.tower.event;
    if(!event || slot.data.tower.room!=='event'||!['chest','trap'].includes(event.type)||event.state!=='pending')return;
    const trapped=event.type==='trap';
    const reward=trapped?null:REWARDS.chestReward(Math.random,RENAISSANCE.multiplier(slot.data));
    const trapType=trapped?TRAPS.select(Math.random):null;
    const okay=await commitBattle(data=>{
      const current=data.tower.event;
      if(!current||current.state!=='pending')throw Error('Coffre déjà ouvert');
      current.state='opened';
      if(trapped){
        current.trapType=trapType;current.trapAcknowledged=false;
        TRAPS.apply(data.tower,trapType);
      }else{
        current.reward=reward;
        current.rewardAcknowledged=false;
        REWARDS.grant(data,reward);
      }
      appendTowerHistory(data.tower,trapped?'Piège : '+TRAPS.TYPES[trapType].description+' (2 prochains étages).':'Coffre ouvert : '+rewardLine(reward));
    });
    if(!okay){
      // Rare échec d’écriture : conserver une possibilité de réessayer sans perdre le coffre.
      $('openChestBtn').hidden=false;
      $('openChestBtn').textContent='🎁 RÉESSAYER';
      return;
    }
    // La fenêtre de résultat est ouverte par le rendu APRÈS la sauvegarde.
    // Ni double annonce ni seconde interaction : le piège est révélé ici.
    // V16.1.4 : les sons de coffre/piège sont joués au résultat final de la roulette.
  }
  async function finishCurrentEvent(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||slot.data.tower.room!=='event')return;
    const event=slot.data.tower.event;
    if(!event)return;
    if(event.type==='combat'?!['won','captured'].includes(event.state):event.state!=='opened')return;
    const floor=slot.data.tower.floor;
    const ok=await commitTower(tower=>{
      tower.floor+=1;
      TRAPS.advance(tower); // expiration après les deux étages qui suivent le coffre piégé.
      tower.record=Math.max(tower.record,tower.floor);
      tower.room='rest';tower.event=null;tower.combat=null;
      appendTowerHistory(tower,`Étage ${floor} terminé. Étage ${tower.floor} atteint.`);
    });
    if(ok)showToast(`🏰 Étage ${floor+1} atteint !`);
  }
  function renderRenaissance(slot){
    if(!slot)return;
    const data=slot.data,count=RENAISSANCE.count(data),floor=RENAISSANCE.requiredFloor(data),multiplier=RENAISSANCE.multiplier(data);
    $('renaissanceCount').textContent=String(count);
    $('renaissanceRequired').textContent=String(floor);
    $('renaissanceCurrent').textContent='×'+multiplier;
    $('renaissanceNext').textContent='×'+(multiplier+1);
    $('renaissanceExampleSteaks').textContent=`${20*multiplier} → ${20*(multiplier+1)}`;
    $('renaissanceExampleGigots').textContent=`${5*multiplier} → ${5*(multiplier+1)}`;
    $('renaissanceSteaks').textContent=String(data.food.small);
    $('renaissanceGigots').textContent=String(data.food.large);
    $('renaissanceOwned').textContent=String(data.waifus.length);
    $('renaissancePotions').textContent=String(Object.values(data.potions||SHOP.empty()).reduce((a,b)=>a+b,0));
    const eligible=RENAISSANCE.eligible(data);
    $('renaissanceStatus').textContent=eligible?'Condition remplie.':data.tower.floor<floor?'Atteins cet étage pour débloquer la renaissance.':'Termine la salle en cours pour effectuer une renaissance.';
    $('renaissanceBtn').disabled=!eligible||STATE.actionBusy;
  }
  function requestRenaissance(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||STATE.actionBusy||STATE.autoTowerBusy||!RENAISSANCE.eligible(slot.data))return;
    const expectedCount=RENAISSANCE.count(slot.data),multiplier=RENAISSANCE.multiplier(slot.data);
    openConfirm('Confirmer la renaissance ?',
      `Toutes tes waifus redeviennent niveau 1, tes étages actuel et record passent à 1 et tes steaks et gigots sont perdus. Tes bonus, ta collection et tes potions sont conservés. Gains de nourriture : ×${multiplier} → ×${multiplier+1}. Cette action est irréversible.`,
      async()=>{
        const current=STATE.slots.get(STATE.currentId);
        if(!current||current.id!==slot.id||RENAISSANCE.count(current.data)!==expectedCount||!RENAISSANCE.eligible(current.data))return;
        const ok=await commitBattle(data=>RENAISSANCE.apply(data));
        if(ok){STATE.autoNextAt=0;STATE.autoTowerNextAt=0;STATE.autoRewardSeenAt=0;showToast('Renaissance accomplie !');}
      });
    $('confirmAccept').textContent='Faire une renaissance';
  }
  function requestQuitTower(){
    const slot=STATE.slots.get(STATE.currentId);if(!slot)return;
    openConfirm('Quitter la tour ?',
      `Ton ascension actuelle (étage ${slot.data.tower.floor}) sera abandonnée et tu reviendras à l’étage 1 pour accéder à l’hôpital et à la boutique. Les PV perdus restent perdus. Ta collection, tes bonus et ton record seront conservés.`,
      async()=>{
        const ok=await commitBattle(data=>{
          const tower=data.tower;
          tower.floor=1;tower.room='rest';tower.event=null;tower.combat=null;tower.activeTraps=[];
          for(const w of data.waifus)w.energy=100;
          data.autoCombat=false; // Quitter la tour doit réellement arrêter AUTO.
          appendTowerHistory(tower,'Ascension abandonnée : retour à l’étage 1.');
        });
        if(ok){STATE.activeTab='tour';renderGame();showToast('Retour à l’étage 1.');}
      });
    $('confirmAccept').textContent='Quitter la tour';
  }
  function renderGame(){
    const slot=STATE.slots.get(STATE.currentId);if(!slot){showScreen('home');return;}
    syncAudioScene();
    const data=slot.data,hero=data.waifus.find(h=>h.id===data.activeWaifuId)||data.waifus[0];
    window.BelimonI18n?.addProtectedNames([slot.label,data.profile.pseudo,...data.waifus.map(w=>w.nickname)]);
    const cls=classMap.get(hero.classId);
    $('playingLabel').textContent=slot.label.toLocaleUpperCase('fr');
    $('playingPlayer').textContent=data.profile.pseudo;
    $('floorLabel').textContent=String(data.tower.floor);
    $('sideFloor').textContent=String(data.tower.floor);
    MOTION?.floorChanged(slot.id,data.tower.floor);
    $('sideRecord').textContent=String(data.tower.record);
    const traps=TRAPS.normalize(data.tower.activeTraps,data.tower.floor);
    const status=$('activeTrapsLine');
    status.hidden=!traps.length;
    status.replaceChildren();
    for(const entry of traps){
      const t=TRAPS.TYPES[entry.type];
      const chip=mkEl('span','trap-status-chip',`${t.icon} ${t.description} · ${TRAPS.remaining(entry,data.tower.floor)} ét.`);
      chip.title=`${t.description}. Toutes les waifus. ${entry.startsAtFloor!==undefined && data.tower.floor<entry.startsAtFloor?'Début à l’étage '+entry.startsAtFloor+'. ':''}Dernier étage affecté : ${entry.expiresAtFloor-1}.`;
      status.append(chip);
    }
    $('heroCardName').toggleAttribute('data-i18n-static',!!hero.nickname);$('heroCardName').textContent=heroName(hero);
    $('heroRank').textContent=`Niv. ${hero.level}`;
    if($('activePortrait').getAttribute('src')!==heroPortrait(hero))$('activePortrait').src=heroPortrait(hero);
    $('activePortrait').alt=`${heroName(hero)}, ${cls.role}, niveau ${hero.level}`;
    window.BellymonIdle?.set('activePortrait',hero.classId,hero.hp>0);
    $('hpText').textContent=`${hero.hp} / ${hero.maxHp}`;
    $('hpFill').style.width=`${Math.max(0,Math.min(100,100*hero.hp/Math.max(1,hero.maxHp)))}%`;
    $('energyText').textContent=`${hero.energy} / 100`;
    $('energyFill').style.width=`${Math.max(0,Math.min(100,hero.energy))}%`;
    renderTower(slot);
    // V12 : ne plus reconstruire la totalité de la collection (et ses images)
    // à chaque tour ni à chaque seconde d'effet : rafraîchissement sur changement pertinent.
    const collectionSignature=`${slot.id}|${data.activeWaifuId}|${data.tower.event?.state||''}|${data.waifus.map(w=>
      `${w.id}:${w.level}:${w.xp}:${w.nickname||''}:${w.injuredUntil}:${w.hp}/${w.maxHp}`).join('|')}`;
    if(STATE.lastCollectionSignature!==collectionSignature){
      renderOwnedGrid(slot);STATE.lastCollectionSignature=collectionSignature;
    }
    const bonusSignature=`${slot.id}|${data.bonuses.force}|${data.bonuses.rapidite}|${data.bonuses.constitution}`;
    if(STATE.lastBonusesSignature!==bonusSignature){
      renderBonuses(slot);
      MOTION?.bonusesUpdated(slot.id,data.bonuses);
      STATE.lastBonusesSignature=bonusSignature;
    }
    openTab(STATE.activeTab);
    renderRelayPicker();
    showPendingReward();
    if(!$('waifuDetailOverlay').hidden && STATE.selectedHeroId){
      const detailed=data.waifus.find(w=>w.id===STATE.selectedHeroId);
      if(detailed)renderHeroDetail(slot,detailed);
    }
  }
  function openHeroDetail(heroId){
    const slot=STATE.slots.get(STATE.currentId);
    const hero=slot?.data.waifus.find(h=>h.id===heroId);if(!hero)return;
    STATE.selectedHeroId=heroId;
    STATE.selectedFoodType=slot.data.food.small>0?'small':slot.data.food.large>0?'large':'small';
    $('feedQuantity').value='1';
    STATE.returnFocus=document.activeElement;
    renderHeroDetail(slot,hero);
    $('waifuDetailOverlay').hidden=false;
    $('detailClose').focus();
  }
  function renderHeroDetail(slot,hero){
    const cls=classMap.get(hero.classId);
    $('detailTitle').toggleAttribute('data-i18n-static',!!hero.nickname);$('detailTitle').textContent=`${cls.icon} ${heroName(hero)}`;
    $('detailMeta').textContent=`${cls.name} · Niveau ${hero.level} · ${cls.role}`;
    $('detailPortrait').src=heroPortrait(hero);
    $('detailPortrait').alt=`${heroName(hero)}, niveau ${hero.level}`;
    window.BellymonIdle?.set('detailPortrait',hero.classId,hero.hp>0);
    $('detailHealth').replaceChildren(makeHpBar(hero,'detail-life'));
    const breakdown=BONUSES.breakdown(hero.stats,slot.data.bonuses);
    const trapPenalties=TRAPS.penalties(slot.data.tower.activeTraps,slot.data.tower.floor);
    const effective=COMBAT.combatStats(hero,slot.data.bonuses,{},trapPenalties);
    const detailStats=[['force','detailForce','Force'],['rapidite','detailSpeed','Rapidité'],['constitution','detailConst','Constitution']];
    for(const [key,id,label] of detailStats){
      const stat=breakdown[key];
      $(id).textContent=String(effective[key]);
      const personalAfterTrap=Math.round(stat.personal*(1-trapPenalties[key]));
      $(id).parentElement.title=trapPenalties[key]
        ?`${label} : ${stat.personal} personnels, pièges −${Math.round(trapPenalties[key]*100)} % = ${personalAfterTrap} ; +${stat.bonus} de collection (intouchables) = ${effective[key]}`
        :`${label} : ${stat.personal} personnels + ${stat.bonus} de collection = ${stat.total}`;
    }
    const hasTraps=Object.values(trapPenalties).some(v=>v>0);
    $('detailTrapNote').hidden=!hasTraps;
    $('detailTrapNote').textContent=hasTraps?'☠️ Piège actif : statistiques temporairement réduites.':'';
    const anyGlobal=detailStats.some(([key])=>breakdown[key].bonus>0);
    $('detailAccountBonuses').hidden=!anyGlobal;
    const bonusIcons={force:'💪',rapidite:'⚡',constitution:'🛡️'};
    const activeBonuses=detailStats.filter(([key])=>breakdown[key].bonus>0)
      .map(([key])=>`${bonusIcons[key]} +${breakdown[key].bonus}`);
    $('detailAccountBonuses').textContent=anyGlobal?`🏆 Collection : ${activeBonuses.join(' · ')}`:'';
    $('detailSmallFood').textContent=`×${slot.data.food.small}`;
    $('detailLargeFood').textContent=`×${slot.data.food.large}`;
    for(const type of SHOP.TYPES){
      $('detailPotion'+type[0].toUpperCase()+type.slice(1)).textContent=`×${(slot.data.potions||SHOP.empty())[type]||0}`;
    }
    const inFight=slot.data.tower.event?.type==='combat' && slot.data.tower.event.state==='fighting';
    const pendingInjury=hero.injuredUntil>0;
    $('detailSelect').disabled=inFight || pendingInjury || hero.hp<=0 || hero.id===slot.data.activeWaifuId;
    $('detailSelect').textContent=inFight?'🔒 Combat en cours':pendingInjury?`🏥 ${injurySeconds(hero)} s de soins`:hero.hp<=0?'💀 KO — Hôpital':hero.id===slot.data.activeWaifuId?'✓ Déjà active':'✓ Sélectionner';
    paintDetailSale(slot,hero);
    const target=EVOLUTION.xpToNext(hero.level);
    $('detailEvolutionText').textContent=target?`${hero.xp} / ${target}`:'NIVEAU MAXIMUM';
    $('detailEvolutionFill').style.width=target?`${Math.min(100,Math.round(hero.xp/target*100))}%`:'100%';
    updateFeedingForm(slot,hero);
  }
  function paintDetailSale(slot,hero){
    const sale=SALE.plan(slot.data,hero.id);
    $('detailSell').disabled=!sale.allowed||isSaleBusy();
    $('detailSell').textContent=`🥩 Vendre · ${SALE.price(hero.level)} steaks`;
    $('detailSell').title=sale.allowed?'Vendre définitivement cette waifu':sale.reason;
  }
  function updateFeedingForm(slot,hero){
    const food=slot.data.food, selected=STATE.selectedFoodType;
    const potionSelected=SHOP.TYPES.includes(selected);
    const atMax=hero.level===MAX_LEVEL;
    // Un ancien surplus d'XP peut déjà suffire pour un ou plusieurs niveaux.
    // On les valide explicitement, un par un, hors combat et sans nourriture.
    const ready=EVOLUTION.xpReady(hero);
    const activeCombat=SHOP.inCombat(slot.data);
    const inventory=slot.data.potions||SHOP.empty();
    for(const btn of document.querySelectorAll('.hero-detail-right [data-food-type],.hero-detail-right [data-potion-type]')){
      const type=btn.dataset.foodType||btn.dataset.potionType;
      const isFood=Object.hasOwn(food,type);
      const isSelected=type===selected;
      btn.classList.toggle('is-selected',isSelected);
      btn.setAttribute('aria-pressed',String(isSelected));
      btn.disabled=activeCombat || STATE.feedBusy || STATE.shopBusy || (isFood ? (atMax||(!ready&&!food[type])) : !inventory[type]);
    }
    $('feedQuantityLabel').hidden=potionSelected||ready;
    $('feedQuantityControls').hidden=potionSelected||ready;
    $('feedConfirm').textContent=potionSelected?'Utiliser':ready?'✨ Monter de niveau':'🍽️ Nourrir';
    if(potionSelected){
      const item=SHOP.POTIONS[selected],count=inventory[selected]||0;
      const eligible=SHOP.eligible(slot.data,hero.id);
      $('feedConfirm').disabled=!count||!eligible||STATE.actionBusy||STATE.shopBusy||STATE.feedBusy;
      if(activeCombat){$('feedPreview').textContent='⚔️ Potions indisponibles pendant un combat.';return;}
      if(!count){$('feedPreview').textContent='Tu ne possèdes pas cette potion. Achète-en à la boutique (étage 1).';return;}
      if(hero.hp<=0){$('feedPreview').textContent='💀 Une potion ne réanime pas une waifu KO.';return;}
      if(hero.injuredUntil>0||slot.data.hospital?.slots?.some(b=>b.heroId===hero.id)){
        $('feedPreview').textContent='🏥 Cette waifu est hospitalisée.';return;
      }
      if(hero.hp>=hero.maxHp){$('feedPreview').textContent='❤️ PV déjà au maximum.';return;}
      const amount=Math.min(hero.maxHp-hero.hp,Math.max(1,Math.round(hero.maxHp*item.percent/100)));
      $('feedPreview').textContent=`${item.name} · +${amount} PV (${hero.hp} → ${hero.hp+amount}/${hero.maxHp}) · 1 potion utilisée`;
      return;
    }
    const quantity=$('feedQuantity');
    const available=food[selected]||0;
    quantity.max=String(Math.max(1,available));
    // Ne pas effacer brutalement une saisie incomplète avant sa validation.
    const raw=Number(quantity.value);
    const number=Number.isSafeInteger(raw)&&raw>0?raw:0;
    const controlsDisabled=atMax||activeCombat||ready||available===0||STATE.feedBusy||STATE.shopBusy;
    quantity.disabled=controlsDisabled;
    $('feedMinus').disabled=controlsDisabled||number<=1;
    $('feedPlus').disabled=controlsDisabled||number>=available;
    $('feedMax').disabled=controlsDisabled||number>=available;
    $('feedConfirm').disabled=ready?(activeCombat||STATE.actionBusy||STATE.feedBusy||STATE.shopBusy):(controlsDisabled||STATE.actionBusy||number<1||number>available);
    if(atMax){$('feedPreview').textContent='⭐ Niveau 100 atteint.';return;}
    if(activeCombat){$('feedPreview').textContent='⚔️ Nourrissage indisponible pendant un combat.';return;}
    if(ready){
      const plan=EVOLUTION.planFeed(hero,food,selected,0);
      $('feedPreview').textContent=`Niveau ${plan.levelAfter} disponible grâce à ton XP acquise. Aucun aliment nécessaire. ${plan.remaining} XP reportée.`;
      return;
    }
    if(!available){$('feedPreview').textContent='Aucun aliment de ce type disponible.';return;}
    if(number<1||number>available){$('feedPreview').textContent='Entre une quantité disponible.';return;}
    const plan=EVOLUTION.planFeed(hero,food,selected,number);
    const next=plan.evolves?` → Niveau ${plan.levelAfter}${plan.remaining?' (+'+plan.remaining+' XP reportée)':''}`:'';
    $('feedPreview').textContent=`${plan.consumed} utilisé${plan.consumed>1?'s':''} · ${plan.returned} rendu${plan.returned>1?'s':''} · +${plan.earned} XP${next}`;
  }
  function refreshFeedForm(){
    const slot=STATE.slots.get(STATE.currentId);
    const hero=slot?.data.waifus.find(w=>w.id===STATE.selectedHeroId);
    if(hero && !$('waifuDetailOverlay').hidden){updateFeedingForm(slot,hero);paintDetailSale(slot,hero);}
  }
  function chooseFood(type){
    if(!['small','large',...SHOP.TYPES].includes(type))return;
    STATE.selectedFoodType=type;
    $('feedQuantity').value='1';
    refreshFeedForm();
  }
  function changeFeedQuantity(delta){
    const current=Number($('feedQuantity').value);
    $('feedQuantity').value=String(Math.max(1,(Number.isSafeInteger(current)?current:1)+delta));
    refreshFeedForm();
  }
  function chooseMaxFood(){
    const slot=STATE.slots.get(STATE.currentId);
    const hero=slot?.data.waifus.find(w=>w.id===STATE.selectedHeroId);
    if(!slot || !hero || hero.level===MAX_LEVEL || SHOP.TYPES.includes(STATE.selectedFoodType) || STATE.feedBusy || STATE.actionBusy ||
      ['fighting','awaiting_switch'].includes(slot.data.tower.event?.state))return;
    const available=slot.data.food[STATE.selectedFoodType]||0;
    if(!available)return;
    $('feedQuantity').value=String(available);
    refreshFeedForm();
  }
  async function requestFeed(){
    const slot=STATE.slots.get(STATE.currentId);
    const hero=slot?.data.waifus.find(w=>w.id===STATE.selectedHeroId);
    if(!slot||!hero||STATE.feedBusy||STATE.shopBusy||STATE.actionBusy)return;
    if(['fighting','awaiting_switch'].includes(slot.data.tower.event?.state)){
      showToast('Impossible de nourrir pendant un combat.');return;
    }
    const type=STATE.selectedFoodType;
    if(SHOP.TYPES.includes(type)){await usePotion(type,hero.id);return;}
    const quantity=EVOLUTION.xpReady(hero)?0:Number($('feedQuantity').value);
    let plan;
    try{plan=EVOLUTION.planFeed(hero,slot.data.food,type,quantity);}
    catch(err){showToast('⚠ '+err.message);refreshFeedForm();return;}
    await commitFeed({slotId:slot.id,heroId:hero.id,type,quantity});
  }
  async function commitFeed(request){
    if(!request||STATE.feedBusy||STATE.actionBusy)return;
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||slot.id!==request.slotId)return;
    const hero=slot.data.waifus.find(w=>w.id===request.heroId);
    if(!hero||['fighting','awaiting_switch'].includes(slot.data.tower.event?.state))return;
    STATE.feedBusy=true;
    try{
      const updated=clone(slot);
      const index=updated.data.waifus.findIndex(w=>w.id===request.heroId);
      const result=EVOLUTION.applyFeed(updated.data.waifus[index],updated.data.food,request.type,request.quantity);
      updated.data.waifus[index]=result.hero;
      updated.data.food=result.food;
      updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
      await saveSlot(updated);

      $('feedQuantity').value='1';
      if(updated.data.food[STATE.selectedFoodType]===0 && updated.data.food[request.type==='small'?'large':'small']>0)
        STATE.selectedFoodType=request.type==='small'?'large':'small';
      renderGame();
      const {plan}=result;
      AUDIO.playEffect(plan.evolves?'evolution':'feed');
      // Après chaque repas, montée de niveau comprise, jouer un rot aléatoire.
      if(plan.consumed>0)setTimeout(()=>AUDIO.playEffect('burp'),plan.evolves?430:100);
      MOTION?.feed({evolves:plan.evolves,level:plan.levelAfter});
      const foodName=request.type==='small'?'steak':'gigot';
      const taken=plan.consumed?`${plan.consumed} ${foodName}${plan.consumed>1?'s':''} utilisé${plan.consumed>1?'s':''}`:'Aucun aliment nécessaire';
      const returned=plan.returned?` · ${plan.returned} rendu${plan.returned>1?'s':''}`:'';
      showToast(plan.evolves?`✨ Niveau ${plan.levelAfter} ! ${taken}${returned}${plan.remaining?' · +'+plan.remaining+' XP reportée':''}`:`🍽️ +${plan.earned} XP ! ${taken}${returned}`);
    }catch(err){console.error('Nourrissage :',err);showToast('⚠ Nourrissage impossible : '+err.message);}
    finally{STATE.feedBusy=false;refreshFeedForm();}
  }
  function closeHeroDetail(restoreFocus=true){

    closeRenameHero();
    $('waifuDetailOverlay').hidden=true;
    window.BellymonIdle?.set('detailPortrait',null);
    STATE.selectedHeroId=null;
    if(restoreFocus && STATE.returnFocus?.isConnected)STATE.returnFocus.focus();
  }
  function viewLargeHero(){
    if($('waifuDetailOverlay').hidden)return;
    const img=$('detailPortrait');
    $('largePortrait').src=img.src;
    $('largePortrait').alt=img.alt;
    const hero=STATE.slots.get(STATE.currentId)?.data.waifus.find(h=>h.id===STATE.selectedHeroId);
    window.BellymonIdle?.set('largePortrait',hero?.classId,hero?.hp>0);
    $('portraitOverlay').hidden=false;
    $('portraitClose').focus();
  }
  function closeLargeHero(){
    $('portraitOverlay').hidden=true;
    $('largePortrait').removeAttribute('src');
    window.BellymonIdle?.set('largePortrait',null);
    if(!$('waifuDetailOverlay').hidden)$('detailView').focus();
  }
  async function selectHero(){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||!slot.data.waifus.some(h=>h.id===STATE.selectedHeroId))return;
    const chosen=STATE.selectedHeroId;
    if(chosen===slot.data.activeWaifuId)return;
    if(!heroAvailable(slot.data.waifus.find(h=>h.id===chosen),slot.data.tower)){
      showToast('Cette waifu est blessée ou KO.');return;
    }
    if(slot.data.tower.event?.type==='combat' && slot.data.tower.event.state==='fighting'){
      showToast('Pendant le combat, utilise Divers → Changer de waifu.');return;
    }
    const updated=clone(slot);
    updated.data.activeWaifuId=chosen;
    updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
    try{await saveSlot(updated);closeHeroDetail();renderGame();showToast('Combattante sélectionnée !');}
    catch(e){console.error(e);showToast('⚠ Sélection impossible : sauvegarde indisponible.');}
  }
  function openRenameHero(){
    const slot=STATE.slots.get(STATE.currentId);
    const hero=slot?.data.waifus.find(h=>h.id===STATE.selectedHeroId);
    if(!hero || STATE.actionBusy || STATE.feedBusy || ['fighting','awaiting_switch'].includes(slot.data.tower.event?.state)){
      showToast('Renommage indisponible pendant un combat.');return;
    }
    $('renameHeroInput').value=heroName(hero);
    $('renameHeroOverlay').hidden=false;
    $('renameHeroInput').focus();$('renameHeroInput').select();
  }
  function closeRenameHero(){
    if($('renameHeroOverlay').hidden)return;
    $('renameHeroOverlay').hidden=true;
    if(!$('waifuDetailOverlay').hidden)$('detailRename').focus();
  }
  async function commitRenameHero(event){
    event.preventDefault();
    const slot=STATE.slots.get(STATE.currentId);
    const chosen=STATE.selectedHeroId;
    const hero=slot?.data.waifus.find(h=>h.id===chosen);
    if(!hero || STATE.actionBusy || STATE.feedBusy || ['fighting','awaiting_switch'].includes(slot.data.tower.event?.state))return;
    const nickname=safeText($('renameHeroInput').value);
    if(!nickname || nickname.length>24){showToast('⚠ Choisis un nom de 1 à 24 caractères.');return;}
    const updated=clone(slot);
    updated.data.waifus.find(h=>h.id===chosen).nickname=nickname;
    updated.updatedAt=nowISO();updated.data.lastSavedAt=updated.updatedAt;
    $('renameHeroSave').disabled=true;
    try{
      await saveSlot(updated);
      closeRenameHero();renderGame();showToast(`✏️ Waifu renommée : ${nickname}`);
    }catch(err){console.error('Renommage :',err);showToast('⚠ Renommage non enregistré : '+err.message);}
    finally{$('renameHeroSave').disabled=false;}
  }
  function requestSellHeroes(ids){
    const slot=STATE.slots.get(STATE.currentId);
    if(!slot||isSaleBusy())return;
    const offer=SALE.plan(slot.data,ids);
    if(!offer.allowed){showToast(offer.reason);return;}
    const names=offer.ids.map(id=>heroName(slot.data.waifus.find(h=>h.id===id)));
    const single=offer.ids.length===1;
    const title=single?'Vendre cette waifu ?':'Vendre les waifus sélectionnées ?';
    const message=single?`« ${names[0]} » sera définitivement retirée de ta collection. Tu recevras ${offer.price} steaks. Cette action est irréversible.`
      :`${offer.ids.length} waifus sélectionnées seront définitivement retirées de ta collection. Tu recevras ${offer.price} steaks. Cette action est irréversible.`;
    openConfirm(title,message,async()=>{
      const current=STATE.slots.get(STATE.currentId);
      if(!current||current.id!==slot.id||isSaleBusy())return;
      const liveOffer=SALE.plan(current.data,offer.ids);
      if(!liveOffer.allowed){showToast(liveOffer.reason);return;}
      if(liveOffer.price!==offer.price){showToast('Le prix de vente a changé. Vérifie la sélection.');return;}
      const ok=await commitBattle(data=>SALE.apply(data,offer.ids,offer.price));
      if(ok){
        resetSaleSelection();closeHeroDetail(false);renderGame();
        $('tabWaifus').focus();showToast(`🥩 Vente réussie : +${offer.price} steaks.`);
      }
    });
    $('confirmAccept').textContent=`Vendre · ${offer.price} steaks`;
  }
  function loadGame(id){
    if(!STATE.slots.has(id)){showToast('Partie introuvable.');renderSaveList();return;}
    // Au rechargement / retour au jeu, aucune seconde passée hors écran
    // ne doit être décomptée par une ancienne échéance de malus chronométré.
    const slot=STATE.slots.get(id);
    RELAY.resetTimers(slot.data);
    STATE.turnClock=null;

    if(!$('waifuDetailOverlay').hidden)closeHeroDetail(false);
    STATE.commandMenu='main';STATE.commandMenuKey=null;
    resetSaleSelection();
    STATE.currentId=id;STATE.activeTab='tour';STATE.shopMode='buy';STATE.selectedShopHeroId=null;showScreen('play');renderGame();
    // Reprise d’une ancienne sauvegarde avec coffre encore fermé : même enchaînement automatique.
    if(slot.data.tower.event?.state==='pending' && ['chest','trap'].includes(slot.data.tower.event.type))announceChestThenOpen();
    refreshRecoveredHeroes().catch(e=>console.error('Récupération à l’ouverture :',e));
    showToast('Partie chargée !');
  }
  async function manualSave(){
    const slot=STATE.slots.get(STATE.currentId);if(!slot)return;
    const copy=clone(slot);copy.updatedAt=nowISO();copy.data.lastSavedAt=copy.updatedAt;
    try{await saveSlot(copy);renderGame();showToast('Sauvegarde effectuée !');}
    catch(e){console.error(e);showToast(e.message===SAVE_CONFLICT?'⚠ Modifiée dans un autre onglet : actualise le jeu.':'⚠ Sauvegarde impossible.');}
  }
  function downloadJSON(value,filename){
    const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob),link=mkEl('a');link.href=url;link.download=filename;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function exportSlot(id){
    const slot=STATE.slots.get(id);if(!slot)return;
    downloadJSON(slot,`BELIMON_V2_partie_${slot.id.slice(0,8)}.json`);
    showToast('Sauvegarde JSON exportée.');
  }
  function exportAllSlots(){
    const slots=listSlots();if(!slots.length){showToast('Aucune partie à exporter.');return;}
    const archive={format:ARCHIVE_FORMAT,version:1,exportedAt:nowISO(),slots:slots.map(clone)};
    downloadJSON(archive,`BELIMON_V2_TOUTES_PARTIES_${new Date().toISOString().slice(0,10)}.json`);
    showToast(`💾 ${slots.length} partie${slots.length>1?'s':''} exportée${slots.length>1?'s':''} !`);
  }
  function openConfirm(title,message,action){
    $('confirmTitle').textContent=title;$('confirmMessage').textContent=message;
    STATE.confirmAction=action;$('confirmAccept').textContent='Confirmer';$('confirmOverlay').hidden=false;$('confirmCancel').focus();
  }
  function closeConfirm(){STATE.confirmAction=null;$('confirmOverlay').hidden=true;}
  function confirmDelete(id){
    const slot=STATE.slots.get(id);if(!slot)return;
    openConfirm('Supprimer cette partie ?',`« ${slot.label} » sera définitivement supprimée de ce jeu. Cette action est irréversible. Pense à l’exporter si tu veux la conserver.`,async()=>{
      try{await removeSlot(id);if(STATE.currentId===id)STATE.currentId=null;renderSaveList();showToast('Partie supprimée.');}
      catch(e){console.error(e);showToast('⚠ Suppression impossible.');}
    });
  }
  async function importJSON(json){
    if(typeof json!=='string'||json.length>40_000_000)throw Error('Fichier trop volumineux (40 Mo maximum).');
    let source;try{source=JSON.parse(json);}catch(_){throw Error('JSON illisible.');}
    let originals;
    if(source?.format===ARCHIVE_FORMAT){
      if(source.version!==1 || !Array.isArray(source.slots) || !source.slots.length || source.slots.length>1000)
        throw Error('Archive BELIMON invalide.');
      originals=source.slots;
    }else originals=[source];
    // Tous les éléments sont contrôlés AVANT la première importation.
    originals=originals.map(EVOLUTION.rebalanceLegacySlot);
    if(!originals.every(validSlot))throw Error('Sauvegarde incompatible ou endommagée : aucune partie importée.');
    if(!STATE.storage)throw Error('Stockage indisponible.');
    const timestamp=nowISO();
    const imported=originals.map(original=>{
      const slot=clone(original);slot.id=makeId();slot.saveRevision=0;HOSPITAL.ensure(slot.data);HOSPITAL.complete(slot.data);SHOP.ensure(slot.data);
      slot.createdAt=timestamp;slot.updatedAt=timestamp;slot.data.lastSavedAt=timestamp;
      slot.label=(safeText(original.label).slice(0,27)+' (import)').slice(0,36);
      return slot;
    });
    const added=[];
    try{
      for(const slot of imported){await saveSlot(slot);added.push(slot.id);}
    }catch(error){
      // Ne pas laisser une importation à moitié terminée si le quota est atteint.
      for(const id of added.reverse()){
        try{await removeSlot(id);}catch(rollbackError){console.error('Annulation d’import impossible :',rollbackError);}
      }
      renderSaveList();throw Error(`Import interrompu : ${error.message}. Vérifie tes parties avant de réessayer.`);
    }
    renderSaveList();
    showToast(`💾 ${imported.length} partie${imported.length>1?'s':''} importée${imported.length>1?'s':''} sans écrasement !`);
  }
  function wireEvents(){
    // Un toucher mobile n'autorise souvent le son qu'à la remontée du doigt.
    // On garde ces reprises légères : si un navigateur refuse la première lecture,
    // la suivante peut démarrer la musique du menu sans recharger la page.
    const unlockOnGesture=()=>AUDIO.unlock();
    document.addEventListener('pointerup',unlockOnGesture,true);
    document.addEventListener('keydown',unlockOnGesture,true);
    document.addEventListener('click',unlockOnGesture,true);
    $('openGuideBtn').addEventListener('click',openGuide);
    $('guideBackBtn').addEventListener('click',closeGuide);
    document.querySelectorAll('[data-guide-tab]').forEach(button=>button.addEventListener('click',()=>window.BellymonGuide.show(button.dataset.guideTab)));
    $('audioSettingsBtn').addEventListener('click',openAudioSettings);
    $('audioClose').addEventListener('click',closeAudioSettings);
    $('audioDoneBtn').addEventListener('click',closeAudioSettings);
    $('audioOverlay').addEventListener('click',e=>{if(e.target===$('audioOverlay'))closeAudioSettings();});
    $('audioPreviewBtn').addEventListener('click',()=>{AUDIO.unlock();AUDIO.playEffect('burp');});
    // Le volume général égalise les 3 pistes d'un seul geste. Les réglages
    // individuels restent libres, sans être multipliés par un volume maître.
    $('masterVolume').addEventListener('input',e=>{
      const volume=Number(e.target.value);
      AUDIO.update({musicVolume:volume,combatVolume:volume,sfxVolume:volume});
      paintAudioSettings();
    });
    for(const [input,key] of [['musicEnabled','music'],['sfxEnabled','sfx'],['musicVolume','musicVolume'],['combatVolume','combatVolume'],['sfxVolume','sfxVolume']]){
      $(input).addEventListener(input.endsWith('Enabled')?'change':'input',e=>{
        AUDIO.update({[key]:input.endsWith('Enabled')?e.target.checked:Number(e.target.value)});
        paintAudioSettings();
        if(input==='sfxEnabled' && e.target.checked)AUDIO.playEffect('ui');
      });
    }
    document.querySelectorAll('[data-game-tab]').forEach(tab=>tab.addEventListener('click',()=>openTab(tab.dataset.gameTab)));
    const tabNames=['tour','waifus','bonus','boutique','hopital','renaissance'];
    document.querySelector('.arena-tabs').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      const index=tabNames.indexOf(STATE.activeTab);
      const next=e.key==='Home'?0:e.key==='End'?tabNames.length-1:
        (index+(e.key==='ArrowRight'?1:tabNames.length-1))%tabNames.length;
      openTab(tabNames[next]);$('tab'+tabNames[next][0].toUpperCase()+tabNames[next].slice(1)).focus();e.preventDefault();
    });
    $('autoSpeedSelect').addEventListener('change',changeAutoSpeed);
    $('advanceBtn').addEventListener('click',advanceInTower);
    $('shortcutReducedBtn').addEventListener('click',()=>requestPaidResume('reduced'));
    $('shortcutRecordBtn').addEventListener('click',()=>requestPaidResume('record'));
    $('renaissanceBtn').addEventListener('click',requestRenaissance);
    $('shopBuyTab').addEventListener('click',()=>selectShopMode('buy'));
    $('shopSellTab').addEventListener('click',()=>selectShopMode('sell'));
    $('shopTabs').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      const mode=e.key==='Home'?'buy':e.key==='End'?'sell':STATE.shopMode==='buy'?'sell':'buy';
      selectShopMode(mode);$(mode==='buy'?'shopBuyTab':'shopSellTab').focus();e.preventDefault();
    });
    $('shopOffers').addEventListener('click',event=>{
      const button=event.target.closest('[data-shop-buy]');
      if(button&&!button.disabled)void purchasePotion(button.dataset.shopBuy,button.dataset.foodType);
    });
    $('shopResaleOffers').addEventListener('click',event=>{
      const resale=event.target.closest('[data-shop-sell]');
      if(resale&&!resale.disabled)requestSellPotion(resale.dataset.shopSell);
    });
    $('shopReturn').addEventListener('click',requestQuitTower);
    $('hospitalPatients').addEventListener('click',event=>{
      const id=event.target.closest('[data-hospital-admit]')?.dataset.hospitalAdmit;
      if(id)void admitHospital(id);
    });
    $('hospitalReturn').addEventListener('click',requestQuitTower);
    $('chooseFighterBtn').addEventListener('click',openFighterPicker);
    $('switchFighterBtn').addEventListener('click',openFighterPicker);
    $('fighterClose').addEventListener('click',closeFighterPicker);
    $('fighterOverlay').addEventListener('click',e=>{if(e.target===$('fighterOverlay'))closeFighterPicker();});
    $('openChestBtn').addEventListener('click',openChest);
    $('startCombatBtn').addEventListener('click',startCombat);
    $('commandCombatBtn').addEventListener('click',()=>selectCommandMenu('combat'));
    $('commandMiscBtn').addEventListener('click',()=>selectCommandMenu('misc'));
    $('commandReturnBtn').addEventListener('click',()=>selectCommandMenu('main'));
    $('combatAutoButton').addEventListener('click',toggleAutoCombat);
    $('towerAutoButton').addEventListener('click',toggleAutoCombat);
    $('statusDetailsBtn').addEventListener('click',openEffectsDetails);
    $('effectsClose').addEventListener('click',closeEffectsDetails);
    $('effectsOverlay').addEventListener('click',e=>{if(e.target===$('effectsOverlay'))closeEffectsDetails();});
    document.querySelectorAll('[data-combat-action]').forEach(btn=>
      btn.addEventListener('click',()=>btn.dataset.combatAction==='capture'
        ?takeCaptureAction():takeCombatAction(btn.dataset.combatAction)));
    $('continueBtn').addEventListener('click',finishCurrentEvent);
    $('quitTowerBtn').addEventListener('click',requestQuitTower);
    $('relayQuitBtn').addEventListener('click',requestQuitTower);
    $('eventAnnouncement').addEventListener('click',closeAnnouncement);
    $('eventAnnouncement').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();closeAnnouncement();}});
    $('eventResultClose').addEventListener('click',closeEventResult);
    $('eventResultOverlay').addEventListener('click',e=>{if(e.target===$('eventResultOverlay'))closeEventResult();});
    $('detailClose').addEventListener('click',()=>closeHeroDetail());
    $('waifuDetailOverlay').addEventListener('click',e=>{if(e.target===$('waifuDetailOverlay'))closeHeroDetail();});
    $('detailView').addEventListener('click',viewLargeHero);
    $('detailSelect').addEventListener('click',selectHero);
    $('detailRename').addEventListener('click',openRenameHero);
    $('detailSell').addEventListener('click',()=>requestSellHeroes([STATE.selectedHeroId]));
    $('saleModeBtn').addEventListener('click',toggleSaleMode);
    $('saleBatchBtn').addEventListener('click',()=>requestSellHeroes([...STATE.saleSelection]));
    $('renameHeroForm').addEventListener('submit',commitRenameHero);
    $('renameHeroCancel').addEventListener('click',closeRenameHero);
    $('renameHeroOverlay').addEventListener('click',e=>{if(e.target===$('renameHeroOverlay'))closeRenameHero();});
    document.querySelectorAll('.hero-detail-right [data-food-type],.hero-detail-right [data-potion-type]').forEach(btn=>btn.addEventListener('click',()=>chooseFood(btn.dataset.foodType||btn.dataset.potionType)));
    $('feedQuantity').addEventListener('input',refreshFeedForm);
    $('feedQuantity').addEventListener('change',refreshFeedForm);
    $('feedMinus').addEventListener('click',()=>changeFeedQuantity(-1));
    $('feedPlus').addEventListener('click',()=>changeFeedQuantity(1));
    $('feedMax').addEventListener('click',chooseMaxFood);
    $('feedConfirm').addEventListener('click',requestFeed);
    $('portraitClose').addEventListener('click',closeLargeHero);
    $('portraitOverlay').addEventListener('click',e=>{if(e.target===$('portraitOverlay'))closeLargeHero();});
    $('newGameBtn').addEventListener('click',openCreate);
    $('createBack').addEventListener('click',()=>showScreen('home'));
    $('loadGameBtn').addEventListener('click',()=>showScreen('menu'));
    $('loadBackBtn').addEventListener('click',()=>showScreen('home'));
    $('homeSettingsBtn').addEventListener('click',openAudioSettings);
    $('createForm').addEventListener('submit',handleCreate);
    $('menuBtn').addEventListener('click',()=>showScreen('home'));
    $('manualSaveBtn').addEventListener('click',manualSave);
    $('exportAllBtn').addEventListener('click',exportAllSlots);
    $('importFileBtn').addEventListener('click',()=>$('importFile').click());
    $('importFile').addEventListener('change',async event=>{
      const file=event.target.files?.[0];if(!file)return;
      try{if(file.size>40_000_000)throw Error('Fichier trop volumineux (40 Mo maximum).');await importJSON(await file.text());}
      catch(e){showToast('⚠ '+e.message);}finally{event.target.value='';}
    });
    $('pasteBtn').addEventListener('click',()=>{$('pastePanel').hidden=!$('pastePanel').hidden;if(!$('pastePanel').hidden)$('pasteInput').focus();});
    $('pasteCancel').addEventListener('click',()=>{$('pastePanel').hidden=true;$('pasteInput').value='';});
    $('pasteConfirm').addEventListener('click',async()=>{
      try{await importJSON($('pasteInput').value);$('pasteInput').value='';$('pastePanel').hidden=true;}
      catch(e){showToast('⚠ '+e.message);}
    });
    $('confirmCancel').addEventListener('click',closeConfirm);
    $('confirmAccept').addEventListener('click',async()=>{const action=STATE.confirmAction;closeConfirm();if(action)await action();});
    $('confirmOverlay').addEventListener('click',e=>{if(e.target===$('confirmOverlay'))closeConfirm();});
    window.addEventListener('storage',e=>{
      if(e.key&&(e.key.startsWith(LOCAL_PREFIX)||e.key===TOMBSTONE_KEY))
        showWarning('Une autre fenêtre BELIMON a modifié les sauvegardes. Actualise cette page avant de continuer pour éviter un conflit.');
    });
    document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
      if(!$('eventAnnouncement').hidden)closeAnnouncement();
      else if(!$('eventResultOverlay').hidden)closeEventResult();
      else if(!$('portraitOverlay').hidden)closeLargeHero();
      else if(!$('effectsOverlay').hidden)closeEffectsDetails();
      else if(!$('fighterOverlay').hidden)closeFighterPicker();
      else if(!$('confirmOverlay').hidden)closeConfirm();
      else if(!$('renameHeroOverlay').hidden)closeRenameHero();
      else if(!$('audioOverlay').hidden)closeAudioSettings();
      else if(!$('waifuDetailOverlay').hidden)closeHeroDetail();
      else if(STATE.screen==='guide')closeGuide();
    });
  }
  async function initialize(){
    paintAudioSettings();
    window.BellymonGuide.init({classes:HERO_CLASSES});
    wireEvents();AUDIO.start();await initializeStorage();renderSaveList();showScreen('home');
    STATE.liveTicker=setInterval(()=>{
      liveCombatTick().catch(e=>console.error('Chrono combat :',e));
      liveAutoTowerTick().catch(e=>console.error('Ascension AUTO :',e));
    },100);
    STATE.healTicker=setInterval(()=>refreshRecoveredHeroes().catch(e=>console.error('Convalescence :',e)),1000);
    await refreshRecoveredHeroes();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();
