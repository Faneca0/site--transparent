self.addEventListener('push',event=>{
 let test=false;
 try{test=event.data.json().test===true}catch{}
 const lang=self.navigator.language?.slice(0,2);
 const note=({en:'Test notification received.',es:'Aviso de prueba recibido.'})[lang]||'Notificação de teste recebida.';
 event.waitUntil(self.registration.showNotification('Transparent.bond',{body:test?note:'Tem prazos a rever na sua área pessoal.',icon:'/assets/app-v6-192.png',tag:test?'tb-test':'tb-calendar'}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow('/espaco.html#alertas'));
});
