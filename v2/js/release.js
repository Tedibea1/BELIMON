/* Check for a newer Pages release before the player can start or load a game. */
(() => {
  'use strict';
  const installed=window.BelimonRelease?.id;
  if(!installed||!['https:','http:'].includes(location.protocol))return;
  const root=document.documentElement;
  const hidden='belimon-checking-release';
  const controller=new AbortController();
  const url=new URL(location.href);
  const manifest=new URL('release.json',url);
  manifest.searchParams.set('_',Date.now().toString());
  let finished=false;
  root.classList.add(hidden);
  const finish=()=>{
    if(finished)return false;
    finished=true;
    clearTimeout(timeout);
    root.classList.remove(hidden);
    return true;
  };
  // Do not block offline or slow clients, nor reload after their game is visible.
  const timeout=setTimeout(()=>{if(finish())controller.abort();},2000);
  fetch(manifest,{cache:'no-store',signal:controller.signal})
    .then(response=>response.ok?response.json():null)
    .then(latest=>{
      if(!finish())return;
      const target=latest?.release;
      if(!/^[a-f0-9]{40}$/.test(target||'')||target===installed||url.searchParams.get('release')===target)return;
      url.searchParams.set('release',target);
      location.replace(url.href);
    })
    .catch(()=>finish());
})();
