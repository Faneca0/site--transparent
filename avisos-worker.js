self.addEventListener('push',event=>{
 let test=false;
 try{test=event.data.json().test===true}catch{}
 const lang=self.navigator.language?.slice(0,2);
 const note=({en:'Test notification received.',es:'Aviso de prueba recibido.'})[lang]||'Notificação de teste recebida.';
 const reminder=({en:'You have deadlines to review in your personal area.',es:'Tienes plazos pendientes en tu área personal.'})[lang]||'Tem prazos a rever na sua área pessoal.';
 event.waitUntil(self.registration.showNotification('Transparent.bond',{body:test?note:reminder,icon:'/assets/app-v6-192.png',tag:test?'tb-test':'tb-calendar'}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow('/espaco.html#alertas'));
});
