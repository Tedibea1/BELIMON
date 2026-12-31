/* Approved V2 cast. The stable identifiers still select combat skills and save data. */
(() => {
  'use strict';
  const names=Object.freeze({
    griffeuse:'Anaïs', epeiste:'Bethy', occultiste:'Célia',
    bagarreuse:'Daniela', pretresse:'Émeline', archere_arcanique:'Fanny',
    exorciste:'Gwenaëlle', vampire:'Héloïse', nemesis:'Iris',
    maudite:'Johanna', spectre:'Keïla', envouteuse:'Lydie',
    mei:'Mei', na_eun:'Na-eun', olivia:'Olivia', paloma:'Paloma', quintina:'Quintina', rina:'Rina'
  });
  const hasPortrait=id=>Object.hasOwn(names,id);
  const nameFor=(id,legacyName)=>hasPortrait(id)?names[id]:legacyName;
  const portraitFor=id=>hasPortrait(id)?`assets/characters/${id}.png`:`../assets/characters/${id}/commun/E.png`;
  window.BellymonCast=Object.freeze({nameFor,portraitFor});
})();
