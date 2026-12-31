// Online features are isolated from the local editor. Never send a vault key, password or plaintext.
import {tr} from './workspace-info.js';
import {dayList} from './workspace-core.js';
export {dayList};
import {saveFile} from './workspace-store.js';
const end='/api/status?workspace=account';
const esc=s=>String(s??'').replace(/[<>&"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const t=s=>tr(s,document.documentElement.lang.slice(0,2));
const errors={
 wallet_balance:'Tem créditos por utilizar ou pagamentos pendentes. Utilize-os ou contacte o apoio antes de eliminar a conta.|You have unused credits or pending payments.|Tiene créditos sin usar o pagos pendientes.',
 analysis_in_progress:'A análise ainda está em processamento. Aguarde e tente novamente.|Analysis is still processing.|El análisis está en curso.',
 payment_reversed:'O pagamento foi devolvido ou contestado.|Payment was reversed or disputed.|El pago fue devuelto o impugnado.',
 checkout_expired:'O pagamento anterior expirou. Pode iniciar outro.|The previous checkout expired.|El pago anterior ha caducado.',

 paid_required:'Escolha a análise Completa ou Premium para aceder a esta ferramenta.|Choose Complete or Premium to use this tool.|Elija Completa o Premium para usar esta herramienta.',
 premium_required:'Esta ferramenta faz parte da análise Premium.|This tool is included in Premium.|Esta herramienta forma parte del análisis Premium.',
 login:'Entre na sua conta online.|Sign in to your online account.|Entre en su cuenta en línea.',
 name:'Use um email ou um nome de 4 a 48 caracteres, sem espaços.|Use an email or a username of 4–48 characters without spaces.|Use un correo o nombre de 4 a 48 caracteres, sin espacios.',
 credentials:'Dados de acesso incorretos.|Incorrect sign-in details.|Datos de acceso incorrectos.',
 taken:'Este identificador não está disponível.|This identifier is unavailable.|Este identificador no está disponible.',
 conflict:'Há uma versão mais recente ou uma operação pendente. Atualize e confirme antes de prosseguir.|Another version or action is pending. Refresh and check before proceeding.|Hay otra versión o una operación pendiente. Actualice y confirme.',
 size:'A cópia excede o limite online de 300 KB. Exporte uma cópia cifrada local para transferir os ficheiros.|Backup exceeds the 300 KB online limit. Export an encrypted local backup to transfer files.|La copia supera 300 KB. Exporte una copia cifrada local para transferir archivos.',
 code:'O código é inválido ou expirou.|The code is invalid or expired.|El código no es válido o ha caducado.',
 limit:'Limite atingido. Tente mais tarde.|Limit reached. Retry later.|Límite alcanzado. Vuelva más tarde.',
 recent:'Por segurança, termine a sessão e volte a entrar.|Please sign out and back in first.|Por seguridad, cierre sesión y vuelva a entrar.',
 team_owner:'Retire os membros antes de encerrar a equipa.|Remove members before closing the team.|Retire a los miembros antes de cerrar el equipo.',
 leave_team:'Saia da equipa antes de eliminar a conta.|Leave the team before deleting your account.|Salga del equipo antes de eliminar su cuenta.',
 active_plan:'Resolva os pagamentos e planos ativos no portal antes de eliminar a conta.|Resolve active plans or pending payments before deleting your account.|Resuelva los pagos y planes antes de eliminar la cuenta.',
 pending:'Pagamento pendente. Confirme o estado antes de voltar a tentar.|Payment pending. Check status before trying again.|Pago pendiente. Confirme el estado antes de reintentar.',
 portal_off:'O portal de cancelamento está indisponível. Tente de novo antes de subscrever.|Cancellation portal unavailable. Try again before subscribing.|El portal de cancelación no está disponible. Inténtelo antes de suscribirse.',
 billing_off:'As novas subscrições estão suspensas.|New subscriptions are paused.|Las nuevas suscripciones están en pausa.',
 existing:'Já existe uma subscrição. Use o portal.|A subscription exists. Use the portal.|Hay una suscripción. Use el portal.',
 unlock:'Verifique a palavra-passe do cofre.|Check your vault password.|Compruebe la contraseña de la caja.',
 offline:'Não foi possível ligar à conta online. As ferramentas locais continuam disponíveis.|Unable to connect to the account. Local tools remain available.|Sin conexión a la cuenta. Las herramientas locales siguen disponibles.',
 permission:'O navegador não autorizou os avisos. Use a exportação de calendário.|The browser did not allow notifications. Use calendar export.|No se permiten notificaciones. Use el calendario.',
 readError:'Não foi possível ler os movimentos.|Could not read transactions.|No se pudieron leer los movimientos.',
 invalid:'Verifique os campos e tente de novo.|Check the fields and try again.|Revise los campos e inténtelo de nuevo.',
 provider:'O serviço externo não concluiu o pedido. Tente mais tarde.|Provider unavailable. Try again later.|El servicio no completó la solicitud. Inténtelo más tarde.'
};
const err=e=>t(errors[e?.message]||errors.invalid);
async function request(action,params={},timeout=38000){
 const response=await fetch(end,{method:action?'POST':'GET',credentials:'same-origin',cache:'no-store',referrerPolicy:'origin',signal:AbortSignal.timeout(timeout),...(action?{headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...params,language:document.documentElement.lang.slice(0,2)})}:{})}).catch(()=>{throw Error('offline')});
 const content=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(content.error||'offline');return content;
}
const card=(label,inside)=>`<section class="card stack"><h2>${t(label)}</h2>${inside}</section>`;
const desc=label=>`<p class="note">${t(label)}</p>`;
const btn=(a,label,v='',cls='secondary')=>`<button type="button" class="${cls}" data-online="${a}" data-key="${esc(v)}">${t(label)}</button>`;
const row=s=>`<div class="actions">${s}</div>`;
const nav=(page,label)=>`<a href="#${page}" class="btn secondary">${t(label)}</a>`;
const field=(key,label,type='text',extra='')=>`<label>${t(label)}<input name="${key}" type="${type}" required ${extra}></label>`;
const fold=(label,inside)=>`<details><summary>${t(label)}</summary><div class="stack portal-panel">${inside}</div></details>`;
const form=(a,html,submit)=>`<form class="stack" data-form="${a}">${html}${row(`<button type="submit">${t(submit)}</button>`)}</form>`;
const pass=(key='password',current=false)=>field(key,current?'Palavra-passe|Password|Contraseña':'Nova palavra-passe (12 ou mais caracteres)|New password (12+ characters)|Nueva contraseña (12 caracteres o más)','password',`minlength="12" maxlength="256" autocomplete="${current?'current-password':'new-password'}"`);
const confirmPass=()=>field('repeat','Confirmar palavra-passe|Repeat password|Repetir contraseña','password','minlength="12" maxlength="256" autocomplete="new-password"');
const login=()=>field('login','Número de cliente ou email|Customer number or email|Número de cliente o correo','text','autocomplete="username" autocapitalize="off" maxlength="254"');
const opt=(values)=>values.map(([id,text])=>`<option value="${esc(id)}">${esc(text)}</option>`).join('');
const refresh='Atualizar|Refresh|Actualizar';
const account='Conta online|Online account|Cuenta en línea';
const verify='Confirmar|Confirm|Confirmar';
const join='Criar conta|Create account|Crear cuenta';
const refCode=()=>{try{const r=new URLSearchParams(location.search).get('ref');if(/^[\w-]{16}$/.test(r||''))sessionStorage.setItem('tb-ref',r);return sessionStorage.getItem('tb-ref')||''}catch{return ''}};
const chosen=()=>{try{return JSON.parse(localStorage.getItem('tb-sync-v1')||'null')}catch{return null}};
function link(data){if(data)localStorage.setItem('tb-sync-v1',JSON.stringify(data));else localStorage.removeItem('tb-sync-v1')}
let queue=Promise.resolve();
// Only pull into a linked local revision that is known to have reached this account.
export async function fetchLinked(pid,localRevision){
 const selected=chosen();
 if(!selected||selected.pid!==pid||!navigator.onLine)return;
 await queue;
 const cfg=chosen();if(!cfg||cfg.pid!==pid||cfg.uid!==selected.uid)return;
 const {doc}=await request('cloudGet',{uid:cfg.uid},5500);
 if(!doc||doc.revision===cfg.revision)return;
 if(localRevision!==cfg.localRevision)throw Error('conflict');
 const current=()=>{const v=chosen();return v?.pid===pid&&v?.uid===cfg.uid&&v?.revision===cfg.revision&&v?.localRevision===localRevision};
 if(!current())return;
 return {box:doc.box,current,applied:revision=>{if(current())link({...cfg,localRevision:revision,revision:doc.revision})}};
}
export function afterSave(profile,box,data,notify){
 const pid=profile?.id,localRevision=profile?.revision;if(!pid)return;
 const uid=chosen()?.uid;
 if(!uid||chosen()?.pid!==pid)return;
 const days=dayList(data);
 queue=queue.then(async()=>{
  const conf=chosen();if(!conf||conf.uid!==uid||conf.pid!==pid)return;
  if(box.box.length>409600)throw Error('size');
  const current=await request();if(current.account?.uid!==uid)throw Error('login');
  if(chosen()?.pid!==pid||chosen()?.uid!==uid)return;
  const r=await request('cloudPut',{revision:conf.revision,box,uid});
  if(chosen()?.pid===pid&&chosen()?.uid===uid)link({...conf,revision:r.revision,localRevision});
  if(current.account.notices.push||current.account.notices.email)await request('alertsUpdate',{days,uid});
 }).catch(e=>notify(t('Só foi guardada a cópia local. |Saved locally only. |Solo se guardó localmente. ')+err(e)));
}
function signedOut(s){
 const ref=refCode();
 const start=desc('Entre para sincronizar um perfil ou colaborar com a equipa. As ferramentas locais também funcionam sem conta.|Sign in to sync a profile or work with your team. Local tools also work without an account.|Entre para sincronizar o colaborar con su equipo. Las herramientas locales también funcionan sin cuenta.');
 const sign=form('login',grid(login()+pass('password',true)),'Entrar|Sign in|Entrar');
 const register=form('register',field('login','Email|Email|Correo electrónico','email','autocomplete="email" maxlength="254"')+grid(pass()+confirmPass())+
 (ref?desc('Convite recebido. Crie a primeira tarefa na equipa ou verifique a conta para receber a recompensa.|Invitation received. Add your first team task or verify your account to claim your reward.|Invitación recibida. Cree su primera tarea de equipo o verifique su cuenta para recibir la recompensa.'):'')+
 desc('Use uma palavra-passe diferente da do cofre. Guarde o código de recuperação apresentado no final.|Choose a password different from your vault password. Save the recovery code shown afterwards.|Elija una contraseña distinta de la caja. Guarde el código de recuperación.')+
 `<label class="row"><input type="checkbox" required>${t('Li e aceito as |I agree to the |Acepto las ')}<a target="_blank" rel="noopener" href="/termos.html#espaco">${t('condições|terms|condiciones')}</a> · <a target="_blank" rel="noopener" href="/privacidade.html#espaco">${t('privacidade|privacy|privacidad')}</a></label>`,join);
 const recover=fold('Recuperar a conta|Recover account|Recuperar la cuenta',desc('O código permite redefinir a palavra-passe da conta. A chave do cofre mantém-se independente.|The code resets the account password only. The vault password is independent.|El código restablece la contraseña de la cuenta. La clave de la caja es independiente.')+
 (s.email?form('requestReset',login(),'Pedir código por email|Request email code|Solicitar código por correo'):'')+
 form('reset',login()+field('code','Código de recuperação|Recovery code|Código de recuperación','text','autocomplete="one-time-code"')+grid(pass()+confirmPass()),'Redefinir palavra-passe|Reset password|Restablecer contraseña'));
 return card(account,start+(s.providers.includes('google')?row(btn('connect','Entrar com Google|Sign in with Google|Iniciar sesión con Google','google'))+desc('Na primeira vez, será criada uma conta separada. Para voltar à sua conta, use sempre o mesmo método.|Your first sign-in creates a separate account. Use the same method to return to it.|El primer acceso crea una cuenta separada. Utilice siempre el mismo método para volver a ella.'):'')+fold('Entrar|Sign in|Entrar',sign)+fold(join,register)+recover);
}
const grid=s=>`<div class="grid wide">${s}</div>`;
const nickname=()=>field('nick','Nome na equipa|Team display name|Nombre en el equipo','text','maxlength="40"');
function team(s){
 const g=s.account.team;
 if(!g)return card('Trabalhar em equipa|Work as a team|Trabajar en equipo',desc('Partilhe tarefas e prazos com até 12 pessoas. Os membros veem o quadro, sem acesso ao seu cofre pessoal.|Share tasks and deadlines with up to 12 people. Members can see the board and cannot access your vault.|Comparta tareas y plazos con hasta 12 personas. Los miembros ven el tablero sin acceso a su caja.')+
 grid(form('teamCreate',field('name','Nome da equipa|Team name|Nombre del equipo','text','maxlength="70"')+nickname(),'Criar equipa|Create team|Crear equipo')+form('teamJoin',field('code','Código de convite|Invitation code|Código de invitación')+nickname(),'Aceitar convite|Accept invite|Aceptar invitación')));
 return card('Tarefas e prazos|Tasks and deadlines|Tareas y plazos',
 `<div class="split"><strong>${esc(g.name)} · ${g.tasks.length}/${g.limit}</strong>${btn('refresh',refresh)}</div>`+
 desc('Toda a equipa vê estes dados. Evite dados pessoais ou confidenciais.|Everyone in the team sees this board. Keep sensitive data out.|Todos los miembros ven estos datos. Evite información confidencial.')+
 form('teamAdd','<document-photos target="name"></document-photos>'+field('name','Tarefa|Task|Tarea','text','maxlength="120"')+grid(field('date','Prazo|Deadline|Fecha límite','date')+`<label>${t('Responsável|Assigned to|Responsable')}<select name="assignee">${opt([['',t('Sem atribuição|Unassigned|Sin asignar')],...g.members.map(m=>[m.uid,m.name])])}</select></label>`),'Adicionar tarefa|Add task|Añadir tarea')+
 `<div class="list">${[...g.tasks].sort((a,b)=>Number(a.done)-Number(b.done)||a.date.localeCompare(b.date)).map(x=>`<div class="item"><div class="grow"><strong>${x.done?'✓ ':''}${esc(x.name)}</strong><small>${esc(x.date)} · ${esc(g.members.find(m=>m.uid===x.assignee)?.name||'—')}</small></div>${btn('teamDone',x.done?'Reabrir|Reopen|Reabrir':'Concluir|Done|Completar',x.id)}${g.owner?btn('teamErase','Remover|Remove|Quitar',x.id,'remove'):''}</div>`).join('')}</div>`+
 fold('Membros|Members|Miembros',g.members.map(m=>`<div class="split"><span>${esc(m.name)}</span>${g.owner&&m.uid!==s.account.uid?btn('teamRemove','Remover|Remove|Quitar',m.uid,'remove'):''}</div>`).join('')+
 row((g.owner?btn('teamInvite','Criar convite de 24 h|Create 24h invitation|Crear invitación de 24 h'):'')+btn('teamLeave',g.owner?'Encerrar equipa|Close team|Cerrar equipo':'Sair da equipa|Leave team|Salir del equipo','','remove'))));
}
function cloudPanel(s,ctx){
 if(ctx.tier!=='premium')return card('Sincronização cifrada · Premium|Encrypted sync · Premium|Sincronización cifrada · Premium',
  desc('Pode importar ou apagar uma cópia existente. A ligação e a atualização de perfis requerem a análise Premium.|Import or remove an existing backup. Linking and updating profiles require Premium.|Puede importar o borrar una copia existente. Vincular y actualizar perfiles requiere Premium.')+
  row(btn('cloudGet','Importar versão online|Import online version|Importar versión en línea')+
  (chosen()?.uid===s.account.uid?btn('unlink','Desligar perfil|Unlink profile|Desvincular perfil'):'')+
  btn('cloudDelete','Apagar cópia online|Delete online copy|Borrar copia en línea','','remove')));
 const linked=chosen(),sameUser=linked?.uid===s.account.uid;
 return card('Sincronização cifrada|Encrypted sync|Sincronización cifrada',
 desc('Uma cópia por conta, até 300 KB. O perfil e a chave do cofre ficam separados da conta online. Apenas o navegador decifra o conteúdo. Guarde uma cópia local antes de mudar de dispositivo.|One backup per account, up to 300 KB. Your vault key stays separate from your online account. Only the browser decrypts contents. Keep a local backup before changing devices.|Una copia por cuenta, hasta 300 KB. La clave de la caja es independiente de la cuenta. Solo el navegador descifra el contenido. Guarde una copia local antes de cambiar de dispositivo.')+
 (sameUser?desc('Ao guardar o perfil ligado, envia as alterações. Ao desbloqueá-lo, recebe a última versão se não houver alterações locais pendentes. Noutro dispositivo, comece por importar a versão online.|Saving a linked profile uploads changes. Unlocking it retrieves updates if no local changes are pending. Import the online copy once on a new device.|Guardar un perfil vinculado envía los cambios. Al desbloquearlo se reciben actualizaciones si no hay cambios locales pendientes. En otro dispositivo importe la copia una vez.'):desc('Ao ligar, o perfil cifrado é enviado quando guarda e atualizado ao desbloquear. Só pode ligar um perfil por dispositivo.|Linking uploads the encrypted profile when saved and updates it on unlock. One linked profile per device.|Al vincular, el perfil cifrado se envía al guardar y se actualiza al desbloquear. Un perfil por dispositivo.'))+
 row((ctx.pid?btn('backup',sameUser&&linked.pid===ctx.pid?'Sincronizar agora|Sync now|Sincronizar ahora':'Ligar este perfil|Connect this profile|Vincular este perfil','',''):'')+
 (sameUser?btn('unlink','Parar sincronização|Stop sync|Desconectar'):'')+
 btn('cloudGet','Importar versão online|Import online version|Importar versión en línea')+
 btn('cloudDelete','Apagar cópia online|Delete online copy|Borrar copia en línea','','remove')));
}
function plans(s){
 if(!s.account?.customer)return '';
 return card('Pagamentos anteriores|Previous payments|Pagos anteriores',row(btn('billingPortal','Gerir pagamentos|Manage payments|Gestionar pagos')));
}
const walletTier=tier=>tier==='premium'?'Premium':'Completa';
function wallet(s){
 const w=s.account?.wallet;if(!w)return '';
 const states={pending:'Pagamento pendente',available:'Disponível',reserved:'Em análise',consumed:'Utilizado',expired:'Não concluído',reversed:'Pagamento revertido',revoked:'Crédito de apoio retirado'};
 const labels={standard:'6,99 €',premium:'12,99 €'};
 const options=['standard','premium'].map(tier=>`<div class="item"><div class="grow"><strong>${walletTier(tier)} · ${Number(w.available[tier]||0)} ${t('disponíveis|available|disponibles')}</strong><small>${labels[tier]} / crédito</small></div>${w.enabled?btn('walletCheckout',t('Comprar 1 crédito|Buy 1 credit|Comprar 1 crédito'),tier):''}${w.available[tier]>0?`<a class="btn secondary" href="/analisar.html?plano=${tier}#analysis-form">${t('Utilizar|Use|Utilizar')}</a>`:''}</div>`).join('');
 const rows=w.records.map(r=>`<div class="item"><div class="grow"><strong>${walletTier(r.tier)} · ${esc(states[r.state]||'—')}</strong><small>${new Date(r.created*1000).toLocaleDateString('pt-PT')}${r.source==='admin'?' · Crédito de apoio':''}</small></div>${r.state==='pending'&&w.enabled?btn('walletResume','Retomar pagamento|Resume payment|Reanudar pago',r.purchase):''}${r.state==='reserved'?btn('walletRelease','Libertar crédito|Release credit|Liberar crédito',r.purchase):''}${r.archived&&r.state==='consumed'?`<a class="btn secondary" href="/analise_sucesso_1874387298.html?wallet_report=${encodeURIComponent(r.purchase)}">Consultar</a>`:''}${r.archived?btn('walletErase','Apagar relatório|Delete report|Eliminar informe',r.purchase,'remove'):''}</div>`).join('');
 return card('Os meus créditos|My credits|Mis créditos',
 desc('Um pagamento, um crédito, uma análise. Sem subscrição. Os créditos não utilizados não expiram.|One payment, one credit, one analysis. No subscription. Unused credits do not expire.|Un pago, un crédito, un análisis. Sin suscripción. Los créditos sin usar no caducan.')+
 '<div class="list">'+options+'</div>'+
 row(btn('walletSync','Atualizar créditos|Refresh credits|Actualizar créditos'))+
 (w.records.length?fold('Histórico de compras e relatórios|Purchase and report history|Historial de compras e informes','<div class="list">'+rows+'</div>'):'')+
 desc('Os relatórios feitos com créditos ficam cifrados na conta, até os apagar. O documento original não é guardado. Pode consultar e exportar o relatório sem gastar outro crédito.|Credit reports are encrypted in your account until deleted. The original document is not stored.|Los informes de créditos se guardan cifrados hasta que los elimine. No se guarda el documento original.'));
}
function signedIn(s,ctx){
 const a=s.account;
 return card(account,
 `<div class="split"><span class="chip">${t('Sessão iniciada|Signed in|Sesión iniciada')} · ${esc(a.displayName||'')}</span>${btn('logout','Terminar sessão|Sign out|Cerrar sesión')}</div>`+
 (a.customerNumber?'<div class="item"><div class="grow"><small>Número de cliente</small><strong>'+esc(a.customerNumber)+'</strong></div>'+btn('copyNumber','Copiar número|Copy number|Copiar número')+'</div>':'')+
 row(nav('equipa','A minha equipa|My team|Mi equipo')+nav('alertas','Gerir alertas|Manage alerts|Gestionar alertas'))+
 (a.bankLinked?row(btn('bankStop','Desligar banco|Disconnect bank|Desconectar banco')):'')+
 (a.email&&!a.verified&&s.email?fold('Verificar email|Verify email|Verificar correo',row(btn('verifyEmail','Enviar código|Send code|Enviar código'))+form('confirmEmail',field('code','Código|Code|Código'),verify)):'')+
 fold('Segurança da conta|Account security|Seguridad de la cuenta',
 (a.method==='password'?form('password',pass('current',true)+grid(pass()+confirmPass()),'Alterar palavra-passe|Change password|Cambiar contraseña'):'')+
 row(btn('disconnect','Desligar outros dispositivos|Sign out other devices|Desconectar otros dispositivos')+btn('deleteAccount','Apagar conta online|Delete online account|Eliminar cuenta en línea','','remove'))))+
 wallet(s)+cloudPanel(s,ctx)+plans(s)+card('Recomendar a um amigo|Refer a friend|Recomendar a un amigo',
 desc('Partilhe a ligação. Quando a pessoa criar uma conta através dela e adicionar a primeira tarefa na equipa ou verificar a conta, ambos ganham espaço para mais 10 tarefas no próprio quadro. Limite de 100 tarefas adicionais.|Share the link. When a new account joins with it and adds a first team task or verifies the account, you both get 10 extra slots on your own boards. Limit of 100 additional tasks.|Comparta el enlace. Cuando alguien se registre con él y añada su primera tarea de equipo o verifique la cuenta, ambos ganarán 10 tareas en su propio tablero. Máximo de 100 adicionales.')+
 `<div class="split"><strong>+${a.bonus*10} ${t('tarefas|tasks|tareas')}</strong>${btn('refer','Copiar ligação|Copy link|Copiar enlace')}</div>`);
}
function notices(s){
 const a=s.account,p=a?.notices;
 return card('Avisos automáticos|Automatic reminders|Avisos automáticos',
 a?desc('Enviamos apenas as datas dos avisos para o próximo ano e o destino escolhido. Para atualizar as datas, use o perfil ligado à sincronização ou volte aqui depois de uma alteração. Os avisos são diários e genéricos.|Only reminder dates for the coming year and your selected destination are sent. Update dates here after changes or use your synced profile. Notifications are generic and daily.|Solo se envían fechas del próximo año y el destino elegido. Actualice las fechas aquí después de los cambios o use el perfil sincronizado. Los avisos son diarios y genéricos.')+
 `<span>${p.days} ${t('datas programadas|dates scheduled|fechas programadas')} · ${p.push?'Push ✓ ':''}${p.email?'Email ✓':''}</span>`+
 row((s.pushKey&&'PushManager' in window&&'serviceWorker' in navigator&&'Notification' in window?btn('push',p.push?'Usar este dispositivo|Use this device|Usar este dispositivo':'Ativar neste dispositivo|Enable on this device|Activar en este dispositivo'):'')+
 (p.push&&s.pushKey&&'serviceWorker' in navigator&&'PushManager' in window?btn('testPush','Testar neste dispositivo|Test on this device|Probar en este dispositivo'):'')+
 (s.email&&a.verified&&!p.email?btn('emailAlerts','Ativar email|Enable email|Activar correo'):'')+
 (p.email||p.push?btn('alertsUpdate','Atualizar datas|Update dates|Actualizar fechas')+btn('stopAlerts','Desativar avisos|Turn off reminders|Desactivar avisos','','remove'):'')+nav('conta',account))+
 desc('Se a opção não estiver disponível, adicione a aplicação ao ecrã principal ou use o calendário.|If unavailable, add this app to your home screen or use the calendar.|Si no está disponible, añada la aplicación a la pantalla de inicio o use el calendario.'):row(nav('conta','Entrar para ativar avisos|Sign in for reminders|Entrar para activar avisos')));
}
async function pushSubscription(key){
 if(await Notification.requestPermission()!=='granted')throw Error('permission');
 const reg=await navigator.serviceWorker.register('/avisos-worker.js',{scope:'/avisos/'});
 if(!reg.active)await new Promise((ok,fail)=>{
  const w=reg.installing||reg.waiting;if(!w)return fail(Error('permission'));
  const timeout=setTimeout(()=>fail(Error('permission')),12000);
  w.addEventListener('statechange',()=>{if(w.state==='activated'){clearTimeout(timeout);ok()}});
 });
 const base=key.replaceAll('-','+').replaceAll('_','/');
 const existing=await reg.pushManager.getSubscription();
 return (existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(base+'='.repeat((4-base.length%4)%4)),c=>c.charCodeAt(0))})).toJSON();
}
function renderPortal(s,ctx){
 if(!s.online)return ctx.route==='conta'?desc('Modo local disponível.|Local mode available.|Modo local disponible.'):'';
 if(ctx.route==='financas')return !s.bank?'':card('Ligar banco em Portugal|Connect a bank in Portugal|Conectar banco en Portugal',s.account?
 desc('Acesso de leitura através da Enable Banking por até 24 horas. Autorize no banco e reveja os últimos 90 dias antes de importar. Nunca introduza a senha bancária aqui.|Read-only access via Enable Banking for up to 24 hours. Authorise at your bank and review the last 90 days. Never enter your bank password here.|Acceso de lectura por Enable Banking hasta 24 horas. Autorice en el banco y revise los últimos 90 días. Nunca introduzca su contraseña bancaria aquí.')+
 row(btn('bankList','Consultar bancos e contas|View banks and accounts|Ver bancos y cuentas'))+'<div id="bankbox"></div>':nav('conta',account));
 if(ctx.route==='equipa'&&ctx.tier!=='premium'&&!s.account?.team)return '';
 if(ctx.route==='equipa')return s.account?team(s):card(account,row(nav('conta','Entrar ou criar conta|Sign in or register|Entrar o registrarse')));
 if(ctx.route==='alertas'&&ctx.tier==='free'){
  const p=s.account?.notices;
  return p?.email||p?.push?card('Avisos existentes|Existing alerts|Avisos existentes',btn('stopAlerts','Desativar avisos|Turn off reminders|Desactivar avisos','','remove')):'';
 }
 if(ctx.route==='alertas')return notices(s);
 return s.account?signedIn(s,ctx):signedOut(s);
}
const modal=document.querySelector('#modal');
function display(label,body,save=false){
 const el=document.createElement('section');el.className='stack';
 el.innerHTML=`<h2>${t(label)}</h2><p class="note">${t(save?'Guarde este código fora do site. Só aparece uma vez e não recupera o cofre.|Keep this code off-site. It appears once and cannot recover the vault.|Guarde este código fuera del sitio. Solo aparece una vez y no recupera la caja.':'Copie e partilhe apenas com o destinatário.|Copy and share only with the intended recipient.|Copie y comparta solo con el destinatario.')}</p><code class="portal-code">${esc(body)}</code><div class="actions"><button type="button" class="secondary">${t('Copiar|Copy|Copiar')}</button><button type="button">${t('Fechar|Close|Cerrar')}</button></div>`;
 const [copy,close]=el.querySelectorAll('button');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(body);copy.textContent=t('Copiado|Copied|Copiado')}catch{saveFile(body,'Transparent-code.txt')}};
 close.onclick=()=>{modal.close();modal.replaceChildren()};
 modal.replaceChildren(el);modal.showModal();
}

function vaultPassword(){
 return new Promise(resolve=>{
  const body=document.createElement('form');body.className='stack';body.method='dialog';
  body.innerHTML=`<h2>${t('Importar cópia cifrada|Import encrypted copy|Importar copia cifrada')}</h2>${field('key','Palavra-passe do cofre da cópia online|Online backup vault password|Contraseña de la caja de la copia en línea','password','id="cloud-password" autocomplete="off" maxlength="256" autofocus')}<div class="actions"><button type="button" class="secondary">${t('Cancelar|Cancel|Cancelar')}</button><button type="submit" id="open-cloud">${t('Abrir cofre|Open vault|Abrir caja')}</button></div>`;
  let key='';
  body.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();key=body.elements.key.value;modal.close()});
  body.querySelector('button').onclick=()=>modal.close();
  modal.addEventListener('close',()=>{body.reset();body.remove();resolve(key)},{once:true});
  modal.replaceChildren(body);modal.showModal();
 });
}

export function mountPortal(el,ctx){
 let state=null,working=false;
 const update=async()=>{
  state=await request();
  if(!el.isConnected)return;
  const query=new URLSearchParams(location.search),creditSession=query.get('credit_session');
  if(ctx.route==='conta'&&state.account&&creditSession){
   try{state.account.wallet=await request('walletSync',{uid:state.account.uid,sessionId:creditSession});query.delete('credit_session');history.replaceState(null,'',location.pathname+(query.size?'?'+query.toString():'')+'#conta');sessionStorage.removeItem('tb-wallet-buy-standard');sessionStorage.removeItem('tb-wallet-buy-premium');}
   catch(e){ctx.notify(err(e))}
  }
  el.innerHTML=renderPortal(state,ctx);
  if(ctx.tier!=='premium'&&ctx.route==='equipa'){
   el.querySelectorAll('form,[data-online="teamInvite"],[data-online="teamDone"]').forEach(x=>x.remove());
  }
  el.hidden=!el.innerHTML;
  if(location.hash==='#conta-erro'){history.replaceState(null,'','#conta');ctx.notify(t(errors.provider))}
 };
 const act=async(a,x={},v='')=>{
  if(working||!state)return;working=true;
  const u=state.account,uid=u?.uid;
  const deny=()=>!confirm(t('Confirma esta operação? Não é possível desfazer.|Confirm this action? It cannot be undone.|¿Confirma esta acción? Es irreversible.'));
  el.setAttribute('aria-busy','true');
  try{
   if('repeat' in x&&x.repeat!==x.password)throw Error('invalid');
   delete x.repeat;
   if(['deleteAccount','teamLeave','teamRemove','teamErase','cloudDelete'].includes(a)&&deny())return;
   if(['login','register','reset','connect'].includes(a))x.ref=refCode();
   if(a==='walletCheckout'||a==='walletResume'){
    const existing=a==='walletResume'?u.wallet.records.find(r=>r.purchase===v&&r.state==='pending'):null;if(existing)v=existing.tier;
    if(!['standard','premium'].includes(v))throw Error('invalid');
    if(!confirm('Comprar 1 crédito '+walletTier(v)+' por '+(v==='premium'?'12,99 €':'6,99 €')+'? Pagamento único. Sem subscrição. Ao comprar, aceita as condições e a política de privacidade.'))return;
    const k='tb-wallet-buy-'+v;let purchase;
    try{purchase=existing?.purchase||sessionStorage.getItem(k);if(!/^[a-f0-9]{32}$/.test(purchase||'')){purchase=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(k,purchase)}}catch{throw Error('offline')}
    let result;
    try{result=await request(a,{uid,tier:v,purchase,accept:true},65000)}catch(e){if(e.message==='checkout_expired'||e.message==='conflict')sessionStorage.removeItem(k);throw e}
    if(result.url){const url=new URL(result.url);if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw Error('provider');location.assign(url.href);return;}
    if(result.confirmed){sessionStorage.removeItem(k);await update();ctx.notify('Crédito confirmado.');return}if(result.pending){sessionStorage.removeItem(k);await update();ctx.notify('Pagamento pendente de confirmação.');return}throw Error('pending');
   }
   if(a==='walletSync'){await request(a,{uid},65000);await update();ctx.notify('Créditos atualizados.');return}
   if(a==='walletRelease'||a==='walletErase'){
    if(!confirm(a==='walletRelease'?'Libertar o crédito reservado? Só é possível se nenhuma análise estiver a ser processada.':'Apagar definitivamente o relatório? O crédito já utilizado não será reposto.'))return;
    await request(a,{uid,purchase:v});await update();ctx.notify('Atualizado.');return;
   }
   if(a==='copyNumber'){try{await navigator.clipboard.writeText(u.customerNumber);ctx.notify('Número de cliente copiado.')}catch{display('Número de cliente|Customer number|Número de cliente',u.customerNumber)}return;}
   if(a==='refer'){
    const url=location.origin+'/espaco.html?ref='+encodeURIComponent(u.ref)+'#conta';
    try{await navigator.clipboard.writeText(url);ctx.notify(t('Ligação copiada|Link copied|Enlace copiado'))}catch{display('Convite|Invite|Invitación',url)}
    return;
   }
   if(a==='backup'||a==='cloudDelete'||a==='cloudGet'){
    await queue;const {doc}=await request('cloudGet',{uid});
    if(!el.isConnected)return;
    if(a==='backup'){
     const box=await ctx.backup();
     if(box.box.length>409600)throw Error('size');
     if(doc&&(!chosen()||chosen().revision!==doc.revision||chosen().pid!==ctx.pid)&&!confirm(t('Substituir a cópia online por este perfil? A versão online anterior será perdida.|Replace the online backup with this profile? The earlier online version will be lost.|¿Sustituir la copia en línea? Se perderá la versión anterior.')))return;
     const r=await request('cloudPut',{uid,box,revision:doc?.revision||''});
     link({uid,pid:ctx.pid,revision:r.revision,localRevision:ctx.localRevision});
    }else if(!doc){ctx.notify(t('Não existe uma cópia online.|No online copy yet.|Sin copia en línea.'));return}
    else if(a==='cloudDelete'){await request(a,{uid,revision:doc.revision,confirm:true});link(null)}
    else{
     const password=await vaultPassword();
     if(!password||!el.isConnected)return;
     const pid=await ctx.restore(doc.box,password);
     if(pid)link({uid,pid,revision:doc.revision,localRevision:1});
    }
   }else if(a==='unlink')link(null);
   else if(a==='bankList'){
    const res=await request(a,{uid});const slot=el.querySelector('#bankbox');if(!slot)return;
    slot.innerHTML=res.accounts?form('bankRead',`<label>${t('Conta|Account|Cuenta')}<select name="index">${opt(res.accounts.map(({index,currency})=>[index,(index+1)+' · '+currency]))}</select></label>`,'Rever movimentos|Review transactions|Revisar movimientos')+btn('bankStop','Desligar banco|Disconnect bank|Desconectar banco'):
     form('bankStart',`<label>${t('Banco|Bank|Banco')}<select required name="bank">${opt(res.banks.map(n=>[n,n]))}</select></label>`,'Autorizar no banco|Authorise at bank|Autorizar en el banco');
    return;
   }else if(a==='bankRead'){
    const r=await request(a,{uid,index:Number(x.index),currency:ctx.currency,consent:true});
    if(!r.rows.length)throw Error('readError');
    const csv=['Data;Descrição;Valor',...r.rows.map(([d,n,m])=>d+';"'+n.replace(/[\n\r]/g,' ').replaceAll('"','""')+'";'+m)].join('\n');
    if(el.isConnected)ctx.importCsv(csv,r.skipped,r.more);return;
   }else if(a!=='refresh'){
    if(a==='connect')x.provider=v;
    if(a==='bankStart'){x.provider='bank';a='connect';x.consent=true}
    if(a==='deleteAccount')x.confirm=true;
    if(a==='teamDone'||a==='teamErase')x.task=v;
    if(a==='teamRemove')x.member=v;
    if(a.startsWith('team'))x.version=u.team?.version;
    if(a==='testPush'){
     const reg=await navigator.serviceWorker.getRegistration('/avisos/');
     const sub=reg?.scope===location.origin+'/avisos/'?await reg.pushManager.getSubscription():null;
     if(!sub){ctx.notify(t('Ative os avisos neste dispositivo primeiro.|Enable notifications here first.|Active primero los avisos en este dispositivo.'));return}
     await request(a,{uid,consent:true,subscription:sub.toJSON()});
     ctx.notify(t('Teste enviado. Confirme se recebeu a notificação neste dispositivo.|Test sent. Check for a notification on this device.|Prueba enviada. Compruebe si recibió el aviso en este dispositivo.'));
     return;
    }
    if(['push','alertsUpdate','emailAlerts'].includes(a)){
     if(!ctx.days.length&&!confirm(t('Não há prazos neste perfil. Continuar sem datas programadas?|No dates in this profile. Continue without a schedule?|No hay fechas. ¿Continuar sin avisos programados?')))return;
     x.days=ctx.days;x.consent=true;
     if(a==='push')x.subscription=await pushSubscription(state.pushKey);
    }
    const result=await request(a,{...x,uid});
    if(result.url){
     const u=new URL(result.url);if(u.protocol!=='https:'||!['accounts.google.com','checkout.stripe.com','billing.stripe.com','auth.enablebanking.com'].includes(u.hostname))throw Error('provider');
     location.assign(u.href);return;
    }
    if(a==='stopAlerts'&&navigator.serviceWorker){
     try{const r=await navigator.serviceWorker.getRegistration('/avisos/');if(r?.scope===location.origin+'/avisos/'){const sub=await r.pushManager.getSubscription();if(sub)await sub.unsubscribe();await r.unregister()}}catch{}
    }
    if(['logout','deleteAccount'].includes(a)){link(null);ctx.lockIfOpen();if(!el.isConnected)return}
    if(result.recovery)display('Código de recuperação|Recovery code|Código de recuperación',result.recovery,true);
    if(result.code)display('Convite de utilização única|One-time invitation|Invitación de un solo uso',result.code);
    if(['verifyEmail','requestReset'].includes(a)){ctx.notify(t('Se o email for elegível, receberá um código válido durante 15 minutos.|If eligible, a code valid for 15 minutes will be sent.|Si procede, recibirá un código válido 15 minutos.'));return}
   }
   if(el.isConnected){await update();ctx.notify(t('Atualizado.|Updated.|Actualizado.'))}
  }catch(e){ctx.notify(err(e))}
  finally{working=false;el.removeAttribute('aria-busy')}
 };
 el.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();act(e.target.dataset.form,Object.fromEntries(new FormData(e.target)))});
 el.addEventListener('click',e=>{const b=e.target.closest('button[data-online]');if(!b)return;e.stopPropagation();act(b.dataset.online,{},b.dataset.key)});
 update().catch(()=>{el.textContent=t(errors.offline);el.hidden=false});
}
