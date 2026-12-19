// Christmas 2026 presentation. All effects are decorative and local to the browser.
// Site-owner switch: change this constant and redeploy to disable the theme globally.
export const WINTER_ENABLED=true;
export const WINTER_START=Date.UTC(2026,11,1),WINTER_END=Date.UTC(2027,0,7);
export function winterSeason(now=Date.now()){return WINTER_ENABLED&&Number.isFinite(now)&&now>=WINTER_START&&now<WINTER_END;}
export function mountWinter(doc=document){
 if(!winterSeason()||doc.documentElement.dataset.winterMounted==='true'||!doc.body)return;
 const root=doc.documentElement;
 root.dataset.winterMounted='true';
 root.classList.add('winter-2026');
 function adorn(selector,name){
  for(const el of doc.querySelectorAll(selector)){
   const deco=doc.createElement('span');
   deco.className=name;deco.setAttribute('aria-hidden','true');el.append(deco);
  }
 }
 adorn('.brand:has(> img.brand-image)','winter-hat');
 adorn('.site-header','festive-lights');
 if(doc.body.classList.contains('report-print'))return;
 adorn('.glass-tabbar,.premium-strip,.page-footer,.folio-sheet,.plan-grid','festive-lights');
 adorn('.folio-sheet,.lux-steps,.plan-card,.upload-card,.lux-example-card,.analysis-intro,.topic-card,.service-card,.feature-card','holly-sprig');
}
if(typeof document!=='undefined')mountWinter();
