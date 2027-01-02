/* Catalogue privé : seuls des liens chiffrés sont hébergés dans le dépôt
   public. La Bibliothèque ChatGPT contrôle aussi les droits d'accès. */
(() => {
 'use strict';
 const envelope=Object.freeze({"salt":"tPXqWJoKKNur0LnWk/Dcsg==","iv":"A3GBl0vRrEYYgHzl","data":"hhH/sD1GffUQYZcNRPdBCuLb7a6++diInqaRAOoONpCh4Rlk8N9Z7ZltykxJIwtqlf78gBJw5iTA7ctxADmbk8AqzQhnEV6KnTSbGmDugU69bUo21Wtwx1iz+W3VQ1ubQgJpkwPqjLSUH8AlTh30gvjhG7f8wDYwwxI+3viJjgOo1qUH/YYTRqzVwOgTyWhz4WeEfJmsPP/iugW2+t+D+V+s3MAW3JLymNJqsx3eteYHnl92PjVDCxhCTlSyuZ708L/hxMZGVEUovfyJaUm1DqUl9k8/ScyaN/sV6+1l9Ugmy0vwUQgcrfna7f3xtOczzBa2K3z5k0qqQCA0VjhRVq0QVEd6PO8="});
 const $=id=>document.getElementById(id);
 const setting=$('catalogueSetting'),panel=$('cataloguePanel'),form=$('catalogueForm'),input=$('catalogueCode'),links=$('catalogueLinks'),status=$('catalogueStatus');
 if(!setting||!panel||!form||!input||!links||!status)return;
 const strings={
  fr:{title:'🔒 Catalogue',intro:'Catalogue de développement · accès privé',code:'Code d’accès',unlock:'Ouvrir',lock:'Verrouiller',characters:'👩 Catalogue des personnages',skills:'📚 Catalogue des compétences',wrong:'Code incorrect.',loading:'Vérification…',help:'Les catalogues restent privés dans ton compte ChatGPT.',unavailable:'Utilise le site HTTPS dans un navigateur compatible.'},
  en:{title:'🔒 Catalogue',intro:'Development catalogue · private access',code:'Access code',unlock:'Open',lock:'Lock',characters:'👩 Character catalogue',skills:'📚 Skill catalogue',wrong:'Incorrect code.',loading:'Checking…',help:'The catalogues remain private in your ChatGPT account.',unavailable:'Use the HTTPS site in a supported browser.'}
 };
 const tr=()=>strings[document.documentElement.lang==='en'?'en':'fr'];
 const b64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 let generation=0,statusKey='',busy=false;
 function message(key,error=false){statusKey=key;status.textContent=key?tr()[key]:'';status.dataset.error=String(error);}
 function translate(){
  const t=tr();
  for(const el of setting.querySelectorAll('[data-catalogue-text]'))el.textContent=t[el.dataset.catalogueText];
  if(statusKey)status.textContent=t[statusKey];
 }
 function reset(){
  generation++;busy=false;
  panel.hidden=true;form.hidden=false;input.value='';links.replaceChildren();links.hidden=true;
  $('catalogueLock').hidden=true;$('catalogueUnlock').disabled=false;
  $('catalogueBtn').setAttribute('aria-expanded','false');message('');
 }
 function home(){return document.body.dataset.belimonScreen==='home'&&!$('audioOverlay').hidden;}
 async function unlock(password){
  if(!globalThis.crypto?.subtle)throw new Error('unavailable');
  const bytes=new TextEncoder().encode(password);
  const material=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);
  bytes.fill(0);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(envelope.salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(envelope.iv),additionalData:new TextEncoder().encode('BELIMON2-catalogue-v1')},key,b64(envelope.data));
  const result=JSON.parse(new TextDecoder().decode(plain));
  new Uint8Array(plain).fill(0);
  if(!Array.isArray(result)||result.length!==2||new Set(result.map(x=>x.id)).size!==2)throw new Error('invalid');
  return result.map(item=>{
   const url=new URL(item.url);
   if(!['characters','skills'].includes(item.id)||url.origin!=='https://chatgpt.com'||url.pathname!=='/library'||!url.searchParams.get('file_id'))throw new Error('invalid');
   return {id:item.id,url:url.href};
  });
 }
 $('catalogueBtn').addEventListener('click',()=>{
  if(!home())return;
  if(!panel.hidden){reset();return;}
  panel.hidden=false;$('catalogueBtn').setAttribute('aria-expanded','true');input.focus();
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!home()||panel.hidden||!input.value)return;
  const password=input.value;input.value='';const current=++generation;busy=true;$('catalogueUnlock').disabled=true;message('loading');
  try{
   const items=await unlock(password);
   if(current!==generation||!home()||panel.hidden)return;
   for(const item of items){
    const a=document.createElement('a');a.className='btn subdued catalogue-link';a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.catalogueText=item.id;a.textContent=tr()[item.id];links.append(a);
   }
   form.hidden=true;links.hidden=false;$('catalogueLock').hidden=false;message('help');links.firstElementChild.focus();
  }catch(err){
   if(current!==generation||!home()||panel.hidden)return;
   message(err?.message==='unavailable'?'unavailable':'wrong',true);input.focus();
  }finally{if(current===generation){busy=false;$('catalogueUnlock').disabled=false;}}
 });
 $('catalogueLock').addEventListener('click',()=>{reset();$('catalogueBtn').focus();});
 new MutationObserver(()=>{if(!home())reset();}).observe($('audioOverlay'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{if(!home())reset();}).observe(document.body,{attributes:true,attributeFilter:['data-belimon-screen']});
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('pagehide',reset);
 translate();reset();
})();
