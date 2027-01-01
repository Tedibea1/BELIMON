/* Approved idle loops for large portraits only. The PNG remains the fallback. */
(() => {
  'use strict';
  const ids=['activePortrait','eventEnemyPortrait','detailPortrait','largePortrait'];
  const slots=new Map(ids.map(id=>[id,{img:document.getElementById(id),video:null,wanted:null,loaded:null,failed:null,pending:false}]));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled=false;
  function visible(s){
    if(!s.wanted||document.hidden||reduce.matches||!s.img||s.img.closest('[hidden]'))return false;
    const large=document.getElementById('portraitOverlay'),detail=document.getElementById('waifuDetailOverlay');
    if(large&&!large.hidden&&s.img.id!=='largePortrait')return false;
    if(detail&&!detail.hidden&&!['largePortrait','detailPortrait'].includes(s.img.id))return false;
    const r=s.img.getBoundingClientRect();
    return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
  }
  function stop(s){
    if(!s.video)return;
    if(!s.video.hidden)s.video.hidden=true;
    if(!s.video.paused)s.video.pause();
  }
  function unload(s){
    if(!s.video)return;
    stop(s);s.pending=false;s.loaded=null;s.failed=null;
    s.video.removeAttribute('src');s.video.load();
  }
  function create(s){
    const v=document.createElement('video');v.id=s.img.id+'Idle';v.className='portrait-idle';
    v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='none';
    v.setAttribute('muted','');v.setAttribute('playsinline','');
    v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.tabIndex=-1;v.hidden=true;
    v.addEventListener('playing',()=>{s.pending=false;if(visible(s)&&s.loaded===s.wanted&&!s.failed)v.hidden=false;else stop(s);});
    v.addEventListener('pause',()=>{if(!v.hidden)v.hidden=true;});
    v.addEventListener('error',()=>{if(s.loaded){s.failed=s.loaded;s.pending=false;stop(s);}});
    s.img.after(v);s.video=v;
    return v;
  }
  function sync(){
    scheduled=false;
    for(const s of slots.values()){
      if(!visible(s)){stop(s);continue;}
      if(s.failed===s.wanted)continue;
      const v=s.video||create(s);
      if(s.loaded!==s.wanted){s.loaded=s.wanted;v.src=s.wanted;}
      if(!v.paused||s.pending)continue;
      const source=s.loaded;s.pending=true;
      Promise.resolve(v.play()).catch(()=>{
        if(s.loaded!==source)return;
        if(visible(s)){s.failed=source;stop(s);}
      }).finally(()=>{if(s.loaded===source)s.pending=false;});
    }
  }
  function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(sync);}}
  function set(id,classId,alive=true){
    const s=slots.get(id);if(!s)return;
    const wanted=alive?window.BellymonCast?.idleFor(classId):null;
    if(s.wanted===wanted){queue();return;}
    s.wanted=wanted||null;unload(s);queue();
  }
  // Visibility/size changes cover screens, tabs, dialogs, scroll, and phone rotation.
  const mutation=new MutationObserver(queue);
  mutation.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
  const intersection=new IntersectionObserver(queue);
  for(const s of slots.values())if(s.img)intersection.observe(s.img);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const s of slots.values())stop(s);else queue();});
  reduce.addEventListener('change',queue);
  window.addEventListener('resize',queue,{passive:true});
  window.BellymonIdle=Object.freeze({set});
})();
