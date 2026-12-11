// Progressive mobile navigation and accessible labels. No tracking or extra network APIs.
const labels={pt:{menu:'Menu',navigation:'Navegação principal',language:'Idioma do site',progress:'Progresso de leitura do documento'},en:{menu:'Menu',navigation:'Main navigation',language:'Site language',progress:'Document processing progress'},es:{menu:'Menú',navigation:'Navegación principal',language:'Idioma del sitio',progress:'Progreso de lectura del documento'}};
export function uiLabels(lang){return Object.hasOwn(labels,lang)?labels[lang]:labels.pt;}
export function installAccessibility(lang='pt'){
 if(!document.getElementById('accessibility-css')){const link=document.createElement('link');link.id='accessibility-css';link.rel='stylesheet';link.href='/assets/accessibility-v5314.css';document.head.append(link);}
 const main=document.querySelector('main');if(main&&document.querySelector('.skip')&&!main.hasAttribute('tabindex'))main.tabIndex=-1;
 const header=document.querySelector('.page-header .nav'),nav=header?.querySelector('nav'),right=header?.querySelector('.nav-right');
 if(!nav||!right){updateAccessibility(lang);return;}
 if(!nav.id)nav.id='site-primary-nav';
 let toggle=header.querySelector('.mobile-nav-toggle');
 if(!toggle){
  toggle=document.createElement('button');toggle.type='button';toggle.className='mobile-nav-toggle';toggle.setAttribute('aria-controls',nav.id);toggle.setAttribute('aria-expanded','false');
  right.prepend(toggle);header.classList.add('mobile-nav-ready');
  const close=(focus=false)=>{toggle.setAttribute('aria-expanded','false');nav.classList.remove('mobile-open');if(focus)toggle.focus();};
  toggle.addEventListener('click',()=>{if(toggle.getAttribute('aria-expanded')==='true')close();else{toggle.setAttribute('aria-expanded','true');nav.classList.add('mobile-open');}});
  header.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){e.preventDefault();close(true);}});
  nav.addEventListener('click',e=>{if(e.target.closest?.('a'))close();});
  const mq=window.matchMedia('(max-width:720px)');const reset=()=>{if(!mq.matches)close();};if(mq.addEventListener)mq.addEventListener('change',reset);else mq.addListener?.(reset);
 }
 updateAccessibility(lang);
}
export function updateAccessibility(lang){
 const l=uiLabels(lang),toggle=document.querySelector('.mobile-nav-toggle'),nav=document.querySelector('.page-header nav'),select=document.getElementById('ui-language'),progress=document.getElementById('progress');
 if(toggle)toggle.textContent=l.menu;if(nav)nav.setAttribute('aria-label',l.navigation);if(select)select.setAttribute('aria-label',l.language);if(progress)progress.setAttribute('aria-label',l.progress);
}
