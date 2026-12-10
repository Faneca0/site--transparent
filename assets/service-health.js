import {getLanguage} from './i18n.js';
import {v3} from './upgrade.js';
const label=document.getElementById('service-health-label'),time=document.getElementById('service-health-time'),button=document.getElementById('service-refresh'),box=document.getElementById('service-health');
let current=null,busy=false;
const lang=()=>document.getElementById('ui-language')?.value||getLanguage();
function render(){const s=current?.state||'checking',keys={checking:'serviceChecking',paused:'servicePaused',reachable:'serviceReachable',unavailable:'serviceUnavailable'};box.dataset.state=s;label.textContent=v3(lang(),keys[s]||keys.unavailable)+(current?.mode==='test'?' · '+v3(lang(),'serviceTest'):'');time.textContent=current?.checkedAt?v3(lang(),'serviceChecked')+' '+new Date(current.checkedAt).toLocaleString(lang()==='pt'?'pt-PT':lang()):'';}
async function refresh(){if(busy)return;busy=true;button.disabled=true;current=null;render();try{const response=await fetch('/api/service-health',{signal:AbortSignal.timeout(14000)});if(!response.ok)throw Error();current=await response.json();}catch{current={state:'unavailable'};}finally{busy=false;button.disabled=false;render();}}
button.addEventListener('click',refresh);document.getElementById('ui-language')?.addEventListener('change',()=>queueMicrotask(render));refresh();
