/* BELIMON shared launcher. Each edition keeps its own storage and game engine. */
(() => {
  'use strict';
  const body=document.body,edition=body.dataset.gameEdition;
  if(!['1','2'].includes(edition))return;
  const languageGate=document.getElementById('belimonLanguageGate'),versionGate=document.getElementById('belimonVersionGate'),app=document.getElementById('app');
  const locale=()=>window.BelimonI18n?.language()==='en'?'en':'fr';
  let phase='language';
  function updateVersionCopy(){
    const en=locale()==='en';
    document.getElementById('versionTitle').textContent=en?'Choose a version':'Choisis une version';
    document.getElementById('versionSubtitle').textContent=en?'Each edition has its own saved games.':'Chaque version possède ses propres sauvegardes.';
    document.getElementById('versionClassic').textContent=en?'Classic adventure':'Aventure classique';
    document.getElementById('versionLevels').textContent=en?'Level progression':'Progression par niveaux';
    document.getElementById('versionBackBtn').textContent=en?'← Back':'← Retour';
  }
  function display(next){
    phase=next;body.dataset.belimonStage=next;
    languageGate.hidden=next!=='language';versionGate.hidden=next!=='version';app.hidden=next!=='game';
    if(next==='version'){updateVersionCopy();versionGate.querySelector('[data-belimon-edition]')?.focus();}
    if(next==='language')languageGate.querySelector('[data-belimon-lang]')?.focus();
    if(next==='game')document.getElementById('homeTitle')?.focus();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function stampVersion(){
    const url=new URL(location.href);url.searchParams.set('edition',edition);url.searchParams.set('locale',locale());
    try{history.replaceState(null,'',url);}catch(_){}
  }
  function selectVersion(target){
    if(!['1','2'].includes(target))return;
    if(target===edition){stampVersion();display('game');return;}
    const base=new URL(edition==='1'?'./':'../',location.href);
    const url=new URL(target==='1'?'index.html':'v2/index.html',base);
    url.searchParams.set('edition',target);url.searchParams.set('locale',locale());location.assign(url.href);
  }
  function quit(){
    const url=new URL(location.href);url.searchParams.delete('edition');url.searchParams.delete('locale');
    try{history.replaceState(null,'',url);}catch(_){}
    display('version');
  }
  document.addEventListener('belimon:language',()=>{
    if(phase==='language')display('version');
    else if(phase==='version')updateVersionCopy();
    else stampVersion();
  });
  versionGate.querySelectorAll('[data-belimon-edition]').forEach(button=>button.addEventListener('click',()=>selectVersion(button.dataset.belimonEdition)));
  document.getElementById('versionBackBtn').addEventListener('click',()=>display('language'));
  document.getElementById('homeQuitBtn').addEventListener('click',quit);
  const params=new URLSearchParams(location.search),requestedLanguage=params.get('locale');
  if(params.get('edition')===edition&&['fr','en'].includes(requestedLanguage)){
    phase='game';window.BelimonI18n?.setLanguage(requestedLanguage);display('game');
  }else display('language');
})();
