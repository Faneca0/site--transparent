// Progressive mobile navigation and accessible labels. No tracking or extra network APIs.
const labels={pt:{menu:'Menu',navigation:'Navegação principal',language:'Idioma do site',progress:'Progresso de leitura do documento'},en:{menu:'Menu',navigation:'Main navigation',language:'Site language',progress:'Document processing progress'},es:{menu:'Menú',navigation:'Navegación principal',language:'Idioma del sitio',progress:'Progreso de lectura del documento'}};
export function uiLabels(lang){return Object.hasOwn(labels,lang)?labels[lang]:labels.pt;}
export function installAccessibility(lang='pt'){
 if(!document.getElementById('accessibility-css')){const link=document.createElement('link');link.id='accessibility-css';link.rel='stylesheet';link.href='/assets/accessibility-v5314.css';document.head.append(link);}
 if(!document.getElementById('reading-css')){
  const sheet=document.createElement('link');sheet.id='reading-css';sheet.rel='stylesheet';sheet.href='/assets/reading-641.css';document.head.append(sheet);
 }
 const main=document.querySelector('main');if(main&&document.querySelector('.skip')&&!main.hasAttribute('tabindex'))main.tabIndex=-1;
 const header=document.querySelector('.page-header .nav'),nav=header?.querySelector('nav'),right=header?.querySelector('.nav-right');
 if(!nav||!right){updateAccessibility(lang);return;}
 if(!nav.id)nav.id='site-primary-nav';
 let toggle=header.querySelector('.mobile-nav-toggle');
 if(!toggle){
  toggle=document.createElement('button');toggle.type='button';toggle.className='mobile-nav-toggle';toggle.setAttribute('aria-controls',nav.id);toggle.setAttribute('aria-expanded','false');
  right.prepend(toggle);header.classList.add('mobile-nav-ready');
  const close=(focus=false)=>{toggle.setAttribute('aria-expanded','false');nav.classList.remove('mobile-open');if(focus)toggle.focus();};
  toggle.addEventListener('click',()=>{if(toggle.getAttribute('aria-expanded')==='true')close();else{toggle.setAttribute('aria-expanded','true');nav.classList.add('mobile-open');nav.querySelector('a[href]')?.focus();}});
  header.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){e.preventDefault();close(true);}});
  nav.addEventListener('click',e=>{if(e.target.closest?.('a'))close();});
  document.addEventListener('pointerdown',e=>{if(!header.contains(e.target))close()});
  document.addEventListener('focusin',e=>{if(!header.contains(e.target))close()});
  const mq=window.matchMedia('(max-width:720px)');const reset=()=>{if(!mq.matches)close();};if(mq.addEventListener)mq.addEventListener('change',reset);else mq.addListener?.(reset);
 }
 installReading(nav,toggle);
 updateAccessibility(lang);
}
export function updateAccessibility(lang){
 const l=uiLabels(lang),toggle=document.querySelector('.mobile-nav-toggle'),nav=document.querySelector('.page-header nav'),select=document.getElementById('ui-language'),progress=document.getElementById('progress');
 if(toggle)toggle.textContent=l.menu;if(nav)nav.setAttribute('aria-label',l.navigation);if(select)select.setAttribute('aria-label',l.language);if(progress)progress.setAttribute('aria-label',l.progress);
}

function installReading(nav,toggle){
 if(document.getElementById('tb-reading')||!window.HTMLDialogElement?.prototype.showModal)return;
 const root=document.documentElement;
 const key='tb.reading.v1';
 const fields=[
  ['large','Texto maior','Larger text','Texto más grande'],
  ['links','Sublinhar ligações','Underline links','Subrayar enlaces'],
  ['still','Reduzir movimento','Reduce motion','Reducir movimiento'],
  ['plain','Ocultar decoração sazonal','Hide seasonal decorations','Ocultar decoración de temporada']
 ];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const open=document.createElement('button');open.type='button';open.className='tb-reading-open';
 open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls','tb-reading');
 open.innerHTML='<span aria-hidden="true">Aa</span><span></span>';
 nav.append(open);
 const panel=document.createElement('dialog');panel.id='tb-reading';panel.setAttribute('aria-labelledby','tb-read-title');
 panel.innerHTML='<div><header><h2 id="tb-read-title"></h2><button type="button" autofocus>×</button></header><section></section><p role="status"></p><footer><button type="button"></button><button type="button"></button></footer></div>';
 document.body.append(panel);
 const [close,reset,finish]=panel.querySelectorAll('button');
 const note=panel.querySelector('p');
 let saved=[];
 try{const parsed=JSON.parse(localStorage.getItem(key));if(Array.isArray(parsed))saved=parsed}catch{}
 const inputs=fields.map(([id])=>{
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=saved.includes(id);
  label.append(document.createElement('span'),input);panel.querySelector('section').append(label);
  input.onchange=()=>apply(true);return input;
 });
 const t=(pt,en,es)=>({pt,en,es})[root.lang.slice(0,2)]||pt;
 let temporary=false;
 function translate(){
  const title=t('Opções de leitura','Reading options','Opciones de lectura');
  panel.querySelector('h2').textContent=title;
  open.title=title;open.setAttribute('aria-label',title);open.lastChild.textContent=title;
  close.setAttribute('aria-label',t('Fechar','Close','Cerrar'));
  reset.textContent=t('Repor','Reset','Restablecer');finish.textContent=t('Concluir','Done','Listo');
  fields.forEach(([,pt,en,es],i)=>inputs[i].previousSibling.textContent=t(pt,en,es));
  note.textContent=temporary?t('As alterações só se aplicam nesta página.','Changes apply to this page only.','Cambios solo para esta página.'):
   t('As preferências ficam guardadas neste navegador.','Preferences are saved in this browser.','Las preferencias se guardan en este navegador.');
  if(motion.matches)note.textContent+=t(' O dispositivo já reduz o movimento.',' Your device already reduces motion.',' El dispositivo ya reduce el movimiento.');
 }
 function apply(write){
  const active=fields.filter((_,i)=>inputs[i].checked).map(f=>f[0]);
  fields.forEach(([id])=>root.classList.toggle('read-'+id,active.includes(id)));
  if(root.dataset.winterMounted==='true')root.classList.toggle('winter-2026',!active.includes('plain'));
  open.classList.toggle('reading-active',!!active.length);
  if(write){
   try{if(active.length)localStorage.setItem(key,JSON.stringify(active));else localStorage.removeItem(key);temporary=false}catch{temporary=true}
  }
  window.dispatchEvent(new Event('tb-reading-change'));
  translate();
 }
 open.onclick=()=>{
  const mobile=toggle.getAttribute('aria-expanded')==='true';
  if(mobile)toggle.click();
  const returnTo=mobile?toggle:open;
  panel.onclose=()=>returnTo.focus({preventScroll:true});
  panel.showModal();
 };
 reset.onclick=()=>{inputs.forEach(el=>el.checked=false);apply(true)};
 finish.onclick=close.onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel)panel.close()};
 new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
 motion.addEventListener?.('change',translate);
 // The seasonal module can finish after the stored preferences are restored.
 if(!root.dataset.winterMounted){
  const season=new MutationObserver(()=>{
   if(!root.dataset.winterMounted)return;
   season.disconnect();
   if(root.classList.contains('read-plain'))root.classList.remove('winter-2026');
  });
  season.observe(root,{attributes:true,attributeFilter:['data-winter-mounted']});
 }
 apply(false);
}
