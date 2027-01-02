// Fixed official Travelpayouts Tiqets widget configuration, limited to verified city IDs.
const cityIds=Object.freeze({lisbon:'76528',porto:'76573',rome:'71631',paris:'66746',london:'67458',barcelona:'66342',newyork:'260932'});
const params=new URLSearchParams(location.search),city=params.get('city'),language=params.get('lang')==='pt'?'pt':'en';
const notice=document.getElementById('widgetNotice');
if(window.parent===window){notice.textContent=language==='pt'?'Abre o catálogo a partir do portal Travel.':'Open the catalogue from the Travel portal.';}
else if(!Object.hasOwn(cityIds,city)){notice.textContent=language==='pt'?'Cidade indisponível.':'City unavailable.';}
else {
 document.documentElement.lang=language;
 const script=document.createElement('script');
 script.async=true;script.charset='utf-8';
 script.src='https://tpemd.com/content?'+new URLSearchParams({currency:'EUR',trs:'630194',shmarker:'834653',language,locale:cityIds[city],layout:'responsive',cards:'4',powered_by:'true',campaign_id:'89',promo_id:'3947'});
 script.addEventListener('load',()=>{notice.textContent=language==='pt'?'Ofertas fornecidas pela Tiqets. Confirma o preço e a disponibilidade.':'Listings supplied by Tiqets. Confirm prices and availability.';});
 script.addEventListener('error',()=>{notice.textContent=language==='pt'?'Não foi possível carregar as ofertas. Usa a ligação direta no portal.':'Could not load listings. Use the direct link in the portal.';});
 document.getElementById('widgetRoot').append(script);
}
