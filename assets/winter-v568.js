// Christmas 2026 presentation. All effects are decorative and local to the browser.
// Site-owner switch: change this constant and redeploy to disable the theme globally.
export const WINTER_ENABLED=true;
export const WINTER_START=Date.UTC(2026,11,1),WINTER_END=Date.UTC(2027,0,7);
export function winterSeason(now=Date.now()){return WINTER_ENABLED&&Number.isFinite(now)&&now>=WINTER_START&&now<WINTER_END;}
export function mountWinter(doc=document){
 if(doc.documentElement.classList.contains('tb-photo-glass')||!winterSeason()||doc.documentElement.dataset.winterMounted==='true'||!doc.body)return;
 const root=doc.documentElement;
 root.dataset.winterMounted='true';
 root.classList.add('winter-2026');
 function adorn(selector,name){
  for(const el of doc.querySelectorAll(selector)){
   const deco=doc.createElement('span');
   deco.className=name;deco.setAttribute('aria-hidden','true');el.append(deco);
  }
 }
 adorn('.site-header .brand:has(> img.brand-image)','winter-hat');
 adorn('.site-header','festive-lights');
 adorn('.site-header,.glass-tabbar','winter-cap');
 adorn('.glass-tabbar,.site-header nav','menu-holly');
 if(doc.body.classList.contains('report-print'))return;
 adorn('body','winter-snowfall');
 adorn('.home-page .tb-welcome','snow-ledge');
 adorn('.home-page .folio-demo','holly-sprig');
}
if(typeof document!=='undefined')mountWinter();

function decorateChristmas(doc){
 if(!doc.documentElement.classList.contains('winter-2026')||doc.body.classList.contains('report-print'))return;
 const hub=doc.querySelector('.home-hub');
 if(!hub||hub.querySelector('.christmas-greeting'))return;
 const scene=doc.createElement('div');
 scene.className='christmas-greeting';
 const message=doc.createElement('p');
 const wish=doc.createElement('em');
 const words=doc.createElement('span');
 message.append(words," ",wish);
 const translate=()=>{
  const greetings={pt:['Feliz Natal','e um próspero Ano Novo'],es:['Feliz Navidad','y próspero Año Nuevo'],en:['Merry Christmas','and a Happy New Year']};
  const lang=doc.documentElement.lang.slice(0,2);
  const items=greetings[lang]||greetings.pt;
  words.textContent=items[0];wish.textContent=items[1];
 };
 translate();
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 const tree=doc.createElement('img');tree.src='/assets/pinheiro.png';tree.width=72;tree.height=90;tree.alt='';tree.loading='lazy';tree.decoding='async';
 const pine=doc.createElement('span');pine.className='snowy-pine';pine.setAttribute('aria-hidden','true');
 pine.append(tree);scene.append(pine,message);
 for(const side of ["left","right"]){
  const burst=doc.createElement("span");
  burst.className="year-spark "+side;burst.setAttribute("aria-hidden","true");scene.append(burst);
 }
 hub.append(scene);
}
if(typeof document!=='undefined')decorateChristmas(document);
