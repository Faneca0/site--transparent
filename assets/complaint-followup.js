'use strict';
(()=>{
 const root=document.querySelector('#seguimento');if(!root)return;if(location.hash==='#seguimento')root.open=true;
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),list=root.querySelector('ul'),key='transparent.followup.v1';
 const states={preparar:'A preparar',enviado:'Enviado',resposta:'A aguardar seguimento',resolvido:'Resolvido'};
 const dateValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const valid=x=>x&&typeof x.id==='string'&&typeof x.ref==='string'&&x.ref.length<=60&&Object.hasOwn(states,x.state)&&dateValid(x.date);
 const history=x=>Array.isArray(x.history)?x.history.filter(h=>h&&Object.hasOwn(states,h.state)&&dateValid(h.date)&&dateValid(h.changed)).slice(-20):[];
 let cases=[];try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(parsed))cases=parsed.filter(valid).slice(0,30)}catch{status.textContent='Não foi possível ler os registos locais.'}
 const save=next=>{try{localStorage.setItem(key,JSON.stringify(next));cases=next;render();status.textContent='Registos atualizados neste dispositivo.';return true}catch{status.textContent='Não foi possível guardar. Verifique as permissões do navegador.';return false}};
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 const download=(name,body,type)=>{const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 const calendar=c=>{const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Transparent.bond//Follow-up//PT','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@transparent.bond','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+c.date.replaceAll('-',''),'SUMMARY:Rever reclamação','DESCRIPTION:Consultar o registo local no Transparent.bond.','END:VEVENT','END:VCALENDAR',''].join('\r\n');download('transparent-seguimento.ics',ics,'text/calendar;charset=utf-8');status.textContent='Importe o ficheiro no seu calendário e escolha uma notificação.'};
 function render(){
  list.replaceChildren();if(!cases.length){list.append(node('li','Ainda não existem registos.'));return}
  const now=today(),open=cases.filter(x=>x.state!=='resolvido'),due=open.filter(x=>x.date<=now).length;list.append(node('li',open.length+' em aberto · '+due+' com seguimento hoje ou em atraso'));
  const sorted=cases.slice().sort((a,b)=>(a.state==='resolvido')-(b.state==='resolvido')||a.date.localeCompare(b.date));
  for(const c of sorted){
   const li=node('li',c.ref+' — '+states[c.state]+' · seguimento: '+c.date+(c.state!=='resolvido'?(c.date<now?' · Em atraso':c.date===now?' · Hoje':''):'')+' '),edit=node('button','Editar'),del=node('button','Apagar');
   edit.type=del.type='button';edit.addEventListener('click',()=>{form.elements.ref.value=c.ref;form.elements.state.value=c.state;form.elements.date.value=c.date;form.dataset.edit=c.id;form.elements.ref.focus()});
   del.addEventListener('click',()=>{if(save(cases.filter(x=>x.id!==c.id))&&form.dataset.edit===c.id){form.reset();delete form.dataset.edit}});
   li.append(edit,document.createTextNode(' '),del);
   if(c.state!=='resolvido'){const btn=node('button','Calendário (.ics)');btn.type='button';btn.addEventListener('click',()=>calendar(c));li.append(document.createTextNode(' '),btn)}
   const events=history(c);if(events.length){const detail=node('details',''),summary=node('summary','Histórico local'),items=node('ul','');for(const h of events.slice().reverse())items.append(node('li',h.changed+' — '+states[h.state]+' · seguimento '+h.date));detail.append(summary,items);li.append(detail)}
   list.append(li);
  }
 }
 form.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(form),ref=String(data.get('ref')||'').trim(),state=String(data.get('state')),date=String(data.get('date')),id=form.dataset.edit||crypto.randomUUID(),old=cases.find(x=>x.id===id),events=history(old||{});
  if(!old||old.state!==state||old.date!==date)events.push({state,date,changed:today()});
  const entry={id,ref,state,date,history:events.slice(-20)};if(!ref||!valid(entry)){status.textContent='Preencha a referência e a data.';return}const next=cases.filter(x=>x.id!==id);if(next.length>=30){status.textContent='Limite de 30 registos; apague um antes de adicionar.';return}if(save([...next,entry])){form.reset();delete form.dataset.edit}});
 root.querySelector('[data-clear]').addEventListener('click',()=>{if(confirm('Apagar todos os registos deste dispositivo?')&&save([])){form.reset();delete form.dataset.edit}});
 root.querySelector('[data-export]').addEventListener('click',()=>download('transparent-reclamacoes.json',JSON.stringify(cases,null,2),'application/json'));
 render();
})();
