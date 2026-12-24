'use strict';
const letterAccess=(()=>{
 const by=id=>document.getElementById(id)
 const panel=by('access'),editor=by('editor'),status=by('check-status')
 const options={cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer'}
 async function check(){
  by('retry').disabled=true
  status.textContent='A verificar o acesso…'
  try{
   const response=await fetch('/api/status?workspace=access',{...options,signal:AbortSignal.timeout(8000)})
   if(!response.ok)throw Error()
   const a=await response.json()
   const active=['standard','premium'].includes(a.tier)&&a.expiresAt>Date.now()/1000
   panel.hidden=active;editor.hidden=!active
   status.textContent=active?'':'Se já recebeu o relatório, abra esta página no mesmo navegador.'
   by('paid-label').textContent=active?(a.tier==='premium'?'Premium':'Completa')+' · Acesso ativo':'Completa e Premium'
  }catch{status.textContent='Não foi possível verificar o acesso. Tente novamente antes de pagar.'}
  finally{by('retry').disabled=false}
 }
 check()
 by('retry').onclick=check
 window.addEventListener('pageshow',e=>{if(e.persisted)check()})
 return async function generate(form,build){
  const button=form.querySelector('button'),msg=by('generation')
  if(button.disabled)return
  button.disabled=true;msg.textContent='A validar o acesso…'
  try{
   const res=await fetch('/api/status?workspace=letters',{...options,signal:AbortSignal.timeout(18000)})
   if([401,402,403,410].includes(res.status)){
    panel.hidden=false;by('paid-label').textContent='Completa e Premium'
    status.textContent='Acesso inativo. Verifique a sua análise neste navegador.'
    msg.textContent='Não foi possível confirmar o plano. O texto que escreveu continua disponível.'
    return
   }
   if(!res.ok)throw Error()
   const data=await res.json()
   if(!data.models||!data.special)throw Error()
   msg.textContent='';build(data)
  }catch{msg.textContent='Não foi possível preparar a carta. Verifique a ligação e tente novamente.'}
  finally{button.disabled=false}
 }
})()
