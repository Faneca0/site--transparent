// Pure validation for the independent Travel purchase. No report/document hashes.
const price={standard:699,premium:1299};
export function checkTravelSession(session,pending,now=Math.floor(Date.now()/1000)){
 if(!pending||!Object.hasOwn(price,pending.tier)||!/^cs_test_[a-zA-Z0-9]{10,250}$/.test(pending.id||'')||!/^([a-f0-9]{64})$/.test(pending.proof||''))return false;
 const m=session?.metadata,pi=session?.payment_intent,c=pi?.latest_charge;
 return session?.id===pending.id&&session.livemode===false&&session.mode==='payment'&&session.status==='complete'&&session.payment_status==='paid'&&session.currency==='eur'&&session.amount_total===price[pending.tier]&&m?.version==='travel-test-v1'&&m?.tier===pending.tier&&m?.proof===pending.proof&&Number.isInteger(session.created)&&session.created<=now&&session.created+7*86400>now&&pi?.status==='succeeded'&&pi?.currency==='eur'&&pi?.amount_received===session.amount_total&&c?.paid===true&&c?.captured===true&&c?.currency==='eur'&&c?.amount===session.amount_total&&c?.refunded===false&&c?.disputed===false&&c?.amount_refunded===0;
}
// Independently scoped checkout metadata; never match contract or credit sessions.
export function travelEventState(event){
 if(event?.livemode!==false||!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired'].includes(event.type))return null;
 const s=event.data?.object,m=s?.metadata;
 if(s?.object!=='checkout.session'||s.livemode!==false||!/^cs_test_[a-zA-Z0-9]{10,250}$/.test(s.id||'')||s.mode!=='payment'||m?.version!=='travel-test-v1'||!Object.hasOwn(price,m.tier)||!/^([a-f0-9]{64})$/.test(m.proof||'')||s.currency!=='eur'||s.amount_total!==price[m.tier])return null;
 if(event.type==='checkout.session.async_payment_failed')return {id:s.id,state:'failed'};
 if(event.type==='checkout.session.expired')return {id:s.id,state:'expired'};
 if(s.status==='complete'&&s.payment_status==='paid')return {id:s.id,state:'paid'};
 if(event.type==='checkout.session.completed'&&s.payment_status==='unpaid')return {id:s.id,state:'pending'};
 return null;
}
export {price as travelPrice};
