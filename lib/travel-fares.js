// Disabled by default. Enable only after approved Travelpayouts access and budget review.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
 if(req.method!=='GET')return res.status(405).json({message:'Método não permitido.'});
 if(process.env.TB_TRAVEL_CACHE_ENABLED!=='1'||!process.env.TRAVELPAYOUTS_TOKEN)return res.status(503).json({message:'API de preços não ligada neste preview. Pesquisa nas fontes externas e regista os preços observados.'});
 const {origin,destination,departure,return:back=''}=req.query;
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 if(typeof origin!=='string'||typeof destination!=='string'||!/^([A-Z]{3})$/.test(origin)||!/^([A-Z]{3})$/.test(destination)||origin===destination||!date(departure)||departure<new Date().toISOString().slice(0,10)||(back&&(!date(back)||back<departure)))return res.status(400).json({message:'Origem, destino ou datas inválidos.'});
 const params=new URLSearchParams({origin,destination,departure_at:departure,one_way:back?'false':'true',currency:'eur',market:'pt',limit:'12',page:'1',sorting:'price',direct:'false',unique:'false',token:process.env.TRAVELPAYOUTS_TOKEN});
 if(back)params.set('return_at',back);
 try{const response=await fetch('https://api.travelpayouts.com/aviasales/v3/prices_for_dates?'+params,{signal:AbortSignal.timeout(7000),redirect:'error'});if(!response.ok)return res.status(503).json({message:'A fonte está temporariamente indisponível. Tenta mais tarde.'});const payload=await response.json();if(payload.success!==true||!Array.isArray(payload.data))throw Error('response');
 const offers=payload.data.filter(o=>o.origin===origin&&o.destination===destination&&String(o.departure_at).slice(0,10)===departure&&(!back||String(o.return_at).slice(0,10)===back)&&Number.isFinite(o.price)&&o.price>0&&(!o.currency||String(o.currency).toLowerCase()==='eur')).slice(0,12).map(o=>({price:o.price,airline:String(o.airline||'').slice(0,10),flight:String(o.flight_number||'').slice(0,16),departure:String(o.departure_at).slice(0,25),transfers:Number.isFinite(o.transfers)?o.transfers:'—',link:typeof o.link==='string'&&o.link.startsWith('/search/')?'https://www.aviasales.com'+o.link:'https://www.aviasales.com/'}));
 return res.status(200).json({retrievedAt:new Date().toISOString(),offers});
 }catch{return res.status(503).json({message:'A fonte está temporariamente indisponível. Tenta mais tarde.'});}
};
