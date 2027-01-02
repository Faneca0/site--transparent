import {checkOrigin} from './space-db.js';
import {verifiedReview} from './plan-access.js';
import {setup,post,protectApi,respondError,HttpError} from './server.js';
import {createPlan,publicCatalog} from './travel-planner.js';
import {travelCheckoutAvailable,verifiedTravel} from './travel-checkout.js';
export default async function travelPlanner(req,res){
 setup(res);
 try{
  if(req.method==='GET'){let testTier=null;try{testTier=(await verifiedTravel(req))?.tier||null}catch{}return res.status(200).json({cities:publicCatalog(),previewDemo:process.env.VERCEL_ENV==='preview',testCheckout:travelCheckoutAvailable(),testTier});}
  checkOrigin(req);
  const input=post(req,res);
  const demo=process.env.VERCEL_ENV==='preview'&&input.demo===true;
  // Demo can never authorize production or create a payment or paid-access cookie.
  if(!demo)await protectApi(req,'payment');
  const tier=demo?(input.demoTier==='premium'?'premium':'standard'):((await verifiedTravel(req))||(await verifiedReview(req))).tier;
  let plan;try{plan=createPlan(input,tier)}catch(e){if(e.message==='premium_required'||e.message==='paid_required')throw new HttpError(402,e.message);throw new HttpError(400,'invalid_input')}
  return res.status(200).json({...plan,demo});
 }catch(e){return respondError(res,e)}
}
