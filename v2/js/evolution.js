/* BELIMON 2.0 — Progression, six profils et XP. Le nom historique de l'API est conservé pour l'interface. */
(() => {
  'use strict';
  const MAX_LEVEL=100;
  const FOOD_POINTS=Object.freeze({small:5,large:25});
  const profile=(name,force,rapidite,constitution,hp)=>Object.freeze({name,stats:Object.freeze({force,rapidite,constitution}),hp});
  const CLASS_PROFILES=Object.freeze({
    assassin:profile('Assassin',20,30,10,110),guerrier:profile('Guerrière',30,10,20,120),
    tank:profile('Tank',20,10,30,160),mage:profile('Mage',30,10,20,100),
    sorciere:profile('Sorcière',30,10,20,100),soigneuse:profile('Soigneuse',20,20,20,130)
  });
  // L'identifiant historique sélectionne la compétence et le portrait. Seul l'archétype détermine les stats.
  const ARCHETYPES=Object.freeze({epeiste:'guerrier',bagarreuse:'tank',archere_arcanique:'mage',occultiste:'sorciere',pretresse:'soigneuse',griffeuse:'assassin',vampire:'guerrier',spectre:'assassin',nemesis:'tank',maudite:'tank',envouteuse:'sorciere',exorciste:'soigneuse',mei:'mage',na_eun:'soigneuse',olivia:'guerrier',paloma:'tank',quintina:'assassin',rina:'sorciere',sabrina:'tank',tamara:'mage',ursula:'sorciere',valentina:'sorciere',wendy:'sorciere',ziyi:'tank',xia:'tank',yuna:'soigneuse'});
  const finiteInt=n=>Number.isSafeInteger(n)&&n>=0;
  const validLevel=level=>Number.isSafeInteger(level)&&level>=1&&level<=MAX_LEVEL;
  function requireLevel(level){if(!validLevel(level))throw Error('Niveau invalide.');}
  function coefficientForLevel(level){requireLevel(level);return (level+2)/5;}
  function xpToNext(level){
    requireLevel(level);
    if(level===MAX_LEVEL)return 0;
    // Le début s'accélère puis rejoint la courbe précédente au niveau 20.
    // Les seuils restent des multiples de 5, comme l'XP des aliments.
    return level<20?Math.round(level*(20+80*(level-1)/19)/5)*5:level*100;
  }
  function profileFor(id){const archetype=ARCHETYPES[id];if(!Object.hasOwn(CLASS_PROFILES,archetype))throw Error('Classe introuvable.');return CLASS_PROFILES[archetype];}
  function characterStats(id,level){const cls=profileFor(id),coef=coefficientForLevel(level);return {stats:Object.fromEntries(Object.entries(cls.stats).map(([k,v])=>[k,Math.max(1,Math.round(v*coef))])),maxHp:Math.max(1,Math.round(cls.hp*coef))};}
  // Les anciennes sauvegardes stockent les stats calculées. Seuls les profils
  // antérieurs exacts sont migrés, sans toucher aux PV, à l'XP ni au combat.
  const LEGACY_STATS=Object.freeze({mage:{force:40,rapidite:10,constitution:10},sorciere:{force:10,rapidite:30,constitution:20}});
  function rebalanceLegacyHero(hero,bonus=0){
    if(!hero||typeof hero.classId!=='string'||!validLevel(hero.level)||!finiteInt(bonus)||!Object.hasOwn(ARCHETYPES,hero.classId))return;
    const archetype=ARCHETYPES[hero.classId];
    // Exorciste a désormais le profil Soigneuse. Migrer les deux anciens
    // profils Sorcière exacts, en conservant la proportion de PV et les KO.
    if(hero.classId==='exorciste'){
      const coef=coefficientForLevel(hero.level),oldMax=Math.round(100*coef);
      if(hero.maxHp!==oldMax||!finiteInt(hero.hp)||hero.hp>oldMax)return;
      const previous=[LEGACY_STATS.sorciere,CLASS_PROFILES.sorciere.stats];
      if(!previous.some(stats=>Object.entries(stats).every(([k,v])=>hero.stats?.[k]===Math.max(1,Math.round(v*coef))+bonus)))return;
      const current=characterStats(hero.classId,hero.level);
      hero.stats=Object.fromEntries(Object.entries(current.stats).map(([k,v])=>[k,v+bonus]));
      hero.hp=hero.hp>0?Math.max(1,Math.round(hero.hp/oldMax*current.maxHp)):0;
      hero.maxHp=current.maxHp;
      return;
    }
    if(!Object.hasOwn(LEGACY_STATS,archetype))return;
    const legacy=LEGACY_STATS[archetype],coef=coefficientForLevel(hero.level),current=characterStats(hero.classId,hero.level);
    if(hero.maxHp!==current.maxHp||!Object.keys(legacy).every(k=>hero.stats?.[k]===Math.max(1,Math.round(legacy[k]*coef))+bonus))return;
    hero.stats=Object.fromEntries(Object.entries(current.stats).map(([k,v])=>[k,v+bonus]));
  }
  function rebalanceLegacySlot(slot){
    if(slot?.format!=='belimon-v2-slot')return slot;
    if(Array.isArray(slot.data?.waifus))for(const hero of slot.data.waifus)rebalanceLegacyHero(hero);
    const enemy=slot.data?.tower?.event?.enemy;
    if(slot.data?.tower?.event?.type==='combat'&&enemy)rebalanceLegacyHero(enemy,enemy.towerStatBonus??0);
    return slot;
  }
  function requireFloor(floor){if(!Number.isSafeInteger(floor)||floor<1)throw Error('Étage invalide.');}
  function enemyLevelRange(floor){
    requireFloor(floor);
    if(floor===1)return {min:1,max:1};
    const band=Math.floor(floor/10),min=Math.min(MAX_LEVEL,band*3+1),max=Math.min(MAX_LEVEL,band*3+3);
    return {min,max};
  }
  function enemyLevelForFloor(floor,rng=Math.random){
    const {min,max}=enemyLevelRange(floor);
    return min===max?min:Math.min(max,min+Math.floor(Math.max(0,rng())*(max-min+1)));
  }
  function validEnemyLevelForFloor(floor,level){
    if(!Number.isSafeInteger(floor)||floor<1||!validLevel(level))return false;
    const {min,max}=enemyLevelRange(floor);
    // Garder les anciennes rencontres de niveau exactement égal à l'étage
    // (plafonné à 100), sans modifier les PV ou les gains de ces parties.
    return (level>=min&&level<=max)||level===Math.min(floor,MAX_LEVEL);
  }
  function enemyTowerStatBonus(floor){requireFloor(floor);return floor>=120?Math.min(1000000,(Math.floor((floor-120)/20)+1)*10):0;}
  // Conserver l'ensemble des XP valides des anciennes sauvegardes. Une
  // modification du seuil ne doit ni effacer des XP gagnées, ni modifier les
  // niveaux/PV/statistiques au chargement d'un combat en cours.
  function validXP(hero){return !!hero&&validLevel(hero.level)&&finiteInt(hero.xp)&&(hero.level===MAX_LEVEL?hero.xp===0:hero.xp<hero.level*100);}
  function xpReady(hero){return validXP(hero)&&hero.level<MAX_LEVEL&&hero.xp>=xpToNext(hero.level);}
  function planFeed(hero,food,type,requested){
    if(!validXP(hero))throw Error('Points d’expérience invalides.');
    if(hero.level===MAX_LEVEL)throw Error('Niveau maximum atteint.');
    if(!Object.hasOwn(FOOD_POINTS,type))throw Error('Nourriture inconnue.');
    if(!finiteInt(requested)||(requested===0&&!xpReady(hero)))throw Error('Quantité invalide.');
    if(!food||!finiteInt(food.small)||!finiteInt(food.large)||requested>food[type])throw Error('Stock insuffisant.');
    const threshold=xpToNext(hero.level),pointsPer=FOOD_POINTS[type];
    const count=Math.min(requested,Math.max(0,Math.ceil((threshold-hero.xp)/pointsPer)));
    const total=hero.xp+count*pointsPer,evolves=total>=threshold,levelAfter=hero.level+(evolves?1:0);
    return Object.freeze({type,requested,consumed:count,returned:requested-count,pointsPer,earned:count*pointsPer,threshold,evolves,levelBefore:hero.level,levelAfter,remaining:levelAfter===MAX_LEVEL?0:evolves?total-threshold:total});
  }
  function applyFeed(hero,food,type,requested){
    const plan=planFeed(hero,food,type,requested);profileFor(hero.classId);
    const resultHero={...hero,stats:{...hero.stats},xp:plan.remaining,level:plan.levelAfter};
    if(plan.evolves){
      const {stats,maxHp}=characterStats(hero.classId,plan.levelAfter);
      resultHero.stats=stats;resultHero.maxHp=maxHp;
      // Une montée de niveau soigne complètement, sans réanimer une waifu KO.
      resultHero.hp=hero.hp>0?maxHp:0;
    }
    return {hero:resultHero,food:{...food,[type]:food[type]-plan.consumed},plan};
  }
  window.BellymonEvolution=Object.freeze({MAX_LEVEL,FOOD_POINTS,CLASS_PROFILES,ARCHETYPES,validLevel,validXP,xpReady,coefficientForLevel,xpToNext,profileFor,characterStats,rebalanceLegacySlot,enemyLevelForFloor,enemyLevelRange,validEnemyLevelForFloor,enemyTowerStatBonus,planFeed,applyFeed});
})();
