'use strict';
(()=>{
 const root=document.querySelector('#seguimento');if(!root)return;if(location.hash==='#seguimento')root.open=true;
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),list=root.querySelector('ul'),key='transparent.followup.v1';
 let cases=[];const valid=x=>x&&typeof x.id==='string'&&typeof x.ref==='string'&&x.ref.length<=60&&['preparar','enviado','resposta','resolvido'].includes(x.state)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date);
 const states={preparar:'A preparar',enviado:'Enviado',resposta:'A aguardar seguimento',resolvido:'Resolvido'};
 try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(parsed))cases=parsed.filter(valid).slice(0,30)}catch{status.textContent='Não foi possível ler os registos locais.'}
 const save=next=>{try{localStorage.setItem(key,JSON.stringify(next));cases=next;render();status.textContent='Registos atualizados neste dispositivo.';return true}catch{status.textContent='Não foi possível guardar. Verifique as permissões do navegador.';return false}};
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 function render(){list.replaceChildren();if(!cases.length){list.append(node('li','Ainda não existem registos.'));return}for(const c of cases){const li=node('li',c.ref+' — '+states[c.state]+' · seguimento: '+c.date+' '),edit=node('button','Editar'),del=node('button','Apagar');edit.type=del.type='button';edit.addEventListener('click',()=>{form.elements.ref.value=c.ref;form.elements.state.value=c.state;form.elements.date.value=c.date;form.dataset.edit=c.id;form.elements.ref.focus()});del.addEventListener('click',()=>{if(save(cases.filter(x=>x.id!==c.id))&&form.dataset.edit===c.id){form.reset();delete form.dataset.edit}});li.append(edit,document.createTextNode(' '),del);list.append(li)}}
 form.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(form),ref=String(data.get('ref')||'').trim(),state=String(data.get('state')),date=String(data.get('date')),id=form.dataset.edit||crypto.randomUUID();const entry={id,ref,state,date};if(!ref||!valid(entry)){status.textContent='Preencha a referência e a data.';return}const next=cases.filter(x=>x.id!==id);if(next.length>=30){status.textContent='Limite de 30 registos; apague um antes de adicionar.';return}if(save([...next,entry])){form.reset();delete form.dataset.edit}});
 root.querySelector('[data-clear]').addEventListener('click',()=>{if(confirm('Apagar todos os registos deste dispositivo?')&&save([])){form.reset();delete form.dataset.edit}});
 root.querySelector('[data-export]').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(cases,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='transparent-reclamacoes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)});
 render();
})();
