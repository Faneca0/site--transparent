// Runs in the bundled Capacitor origin only. Online sessions stay in the system browser.
import {LocalNotifications} from '@capacitor/local-notifications';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {Browser} from '@capacitor/browser';
import {tr} from '../assets/workspace-info.js';
import {dayList} from '../assets/workspace-core.js';
import {encode} from '../assets/workspace-store.js';
export {dayList};
export const fetchLinked=async()=>undefined;
const t=s=>tr(s,document.documentElement.lang.slice(0,2));
const host='https://transparent.bond';
const open=async path=>{
 const url=new URL(path,host);
 if(url.origin!==host)return;
 try{await Browser.open({url:url.href})}catch{alert(t('Não foi possível abrir o site.|Could not open website.|No se pudo abrir la web.'))}
};
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a)return;
 const path=a.getAttribute('href');
 if(path.startsWith('#'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(path.startsWith('/espaco.html#'))location.hash=path.split('#')[1];
 else if(path.startsWith('/')||path.startsWith(host+'/'))open(path);
},true);
export async function exportFile(data,name){
 const path='tb-share/'+crypto.randomUUID()+'/'+name.replace(/[^A-Za-z0-9._-]/g,'_').replace(/^\.+/,'').slice(0,130);
 try{
  const bytes=new Uint8Array(await new Blob([data]).arrayBuffer());
  const {uri}=await Filesystem.writeFile({path,directory:Directory.Cache,data:encode(bytes),recursive:true});
  await Share.share({title:'Transparent.bond',files:[uri]});
 }catch{alert(t('Não foi possível partilhar o ficheiro.|Unable to share file.|No se pudo compartir el archivo.'))}
 finally{setTimeout(()=>Filesystem.rmdir({path:path.split('/').slice(0,2).join('/'),directory:Directory.Cache,recursive:true}).catch(()=>{}),300000)}
}
const pref='tb-device-reminders';
const sync=async days=>{
 const now=Date.now();
 const notifications=days.map(day=>{
  const d=new Date(day*86400000);
  const at=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),9,0);
  if(at<now&&at.toDateString()===new Date().toDateString())at.setTime(now+60000);
  return {id:day,title:'Transparent.bond',body:t('Tem prazos a rever.|Check your reminders.|Revise sus avisos.'),schedule:{at}};
 }).filter(n=>n.schedule.at>now).slice(0,60);
 const pending=await LocalNotifications.getPending();
 if(pending.notifications.length)await LocalNotifications.cancel({notifications:pending.notifications.map(({id})=>({id}))});
 if(notifications.length)await LocalNotifications.schedule({notifications});
 return notifications.length;
};
let queue=Promise.resolve();
function schedule(days){queue=queue.catch(()=>{}).then(()=>sync(days));return queue}
const failed='Não foi possível agendar os avisos. Verifique as permissões.|Could not schedule reminders. Check permissions.|Revise los permisos de avisos.';
export function afterSave(profile,box,data,notify){
 if(profile?.id&&localStorage.getItem(pref)===profile.id)schedule(dayList(data)).catch(()=>notify(t(failed)));
}
LocalNotifications.addListener('localNotificationActionPerformed',()=>{location.hash='alertas'}).catch(()=>{});
export function mountPortal(el,ctx){
 if(ctx.route==='financas')return;
 el.hidden=false;
 const panel=document.createElement('section');panel.className='card stack';el.replaceChildren(panel);
 const append=(kind,text)=>{const a=document.createElement(kind);a.textContent=t(text);panel.append(a);return a};
 if(ctx.route==='alertas'){
  append('h2','Avisos neste dispositivo|On-device reminders|Avisos en el dispositivo');
  append('p','Agende as próximas 60 datas neste dispositivo às 9h locais. Um perfil de cada vez.|Schedule the next 60 dates on this device at 9 am local time. One profile at a time.|Programe las próximas 60 fechas a las 9 h. Un perfil a la vez.');
  const toggle=async enable=>{
   try{
    if(enable){
     if(!ctx.days.length)return ctx.notify(t('Crie primeiro um prazo.|Add a date first.|Añada antes una fecha.'));
     if((await LocalNotifications.requestPermissions()).display!=='granted')throw Error();
    }
    const n=await schedule(enable?ctx.days:[]);
    if(enable&&ctx.pid)localStorage.setItem(pref,ctx.pid);else localStorage.removeItem(pref);
    ctx.notify(t('Datas agendadas · |Dates scheduled · |Fechas programadas · ')+n);
   }catch{ctx.notify(t(failed))}
  };
  append('button','Agendar ou atualizar|Schedule or update|Programar o actualizar').onclick=()=>toggle(true);
  append('button','Desativar|Turn off|Desactivar').onclick=()=>toggle(false);
  return;
 }
 append('h2',ctx.route==='equipa'?'Equipa online|Online team|Equipo en línea':'Conta online|Online account|Cuenta en línea');
 append('p','O site abre no navegador. Os perfis da aplicação ficam neste dispositivo. Para transferir dados, exporte a cópia cifrada e importe-a no site.|The site opens in your browser. App profiles stay on this device. Export an encrypted copy to import on the website.|La web se abre en el navegador. Los perfiles se guardan en la aplicación. Exporte una copia cifrada e impórtela en la web.');
 append('button','Abrir no navegador|Open in browser|Abrir en el navegador').onclick=()=>open('/espaco.html#'+ctx.route);
}
