/* Approved V2 cast. The stable identifiers still select combat skills and save data. */
(() => {
  'use strict';
  const names=Object.freeze({
    griffeuse:'Anaïs', epeiste:'Bethy', occultiste:'Célia',
    bagarreuse:'Daniela', pretresse:'Émeline', archere_arcanique:'Fanny',
    exorciste:'Gwenaëlle', vampire:'Héloïse', nemesis:'Iris',
    maudite:'Johanna', spectre:'Keïla', envouteuse:'Lydie',
    mei:'Mei', na_eun:'Na-eun', olivia:'Olivia', paloma:'Paloma', quintina:'Quintina', rina:'Rina', sabrina:'Sabrina', tamara:'Tamara', ursula:'Ursula', valentina:'Valentina', wendy:'Wendy', ziyi:'Ziyi', xia:'Xia', yuna:'Yuna'
  });
  const hasPortrait=id=>Object.hasOwn(names,id);
  const nameFor=(id,legacyName)=>hasPortrait(id)?names[id]:legacyName;
  const portraitFor=id=>{
    const path=hasPortrait(id)?`assets/characters/${id}.png`:`../assets/characters/${id}/commun/E.png`;
    const version=window.BelimonRelease?.assets?.[path];
    return version?`${path}?v=${version}`:path;
  };
  const idleClips=Object.freeze({yuna:'assets/characters/yuna-idle.mp4',xia:'assets/characters/xia-idle.mp4',ziyi:'assets/characters/ziyi-idle.mp4',wendy:'assets/characters/wendy-idle.mp4',valentina:'assets/characters/valentina-idle.mp4',ursula:'assets/characters/ursula-idle.mp4',tamara:'assets/characters/tamara-idle.mp4',sabrina:'assets/characters/sabrina-idle.mp4',rina:'assets/characters/rina-idle.mp4',quintina:'assets/characters/quintina-idle.mp4',paloma:'assets/characters/paloma-idle.mp4',olivia:'assets/characters/olivia-idle.mp4',na_eun:'assets/characters/na_eun-idle.mp4',mei:'assets/characters/mei-idle.mp4',envouteuse:'assets/characters/envouteuse-idle.mp4',spectre:'assets/characters/spectre-idle.mp4',maudite:'assets/characters/maudite-idle.mp4',nemesis:'assets/characters/nemesis-idle.mp4',vampire:'assets/characters/vampire-idle.mp4',exorciste:'assets/characters/exorciste-idle.mp4',archere_arcanique:'assets/characters/archere_arcanique-idle.mp4',pretresse:'assets/characters/pretresse-idle.mp4',bagarreuse:'assets/characters/bagarreuse-idle.mp4',occultiste:'assets/characters/occultiste-idle.mp4',epeiste:'assets/characters/epeiste-idle.mp4',griffeuse:'assets/characters/griffeuse-idle.mp4'});
  const idleFor=id=>{
    const path=Object.hasOwn(idleClips,id)?idleClips[id]:null;
    const version=path&&window.BelimonRelease?.assets?.[path];
    return version?`${path}?v=${version}`:path;
  };
  window.BellymonCast=Object.freeze({nameFor,portraitFor,idleFor});
})();
