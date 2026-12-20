self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Transparent.bond',{body:'Tem prazos a rever na sua área pessoal.',icon:'/assets/app-v6-192.png',tag:'tb-calendar'}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.openWindow('/espaco.html#alertas'));
});
