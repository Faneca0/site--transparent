import {betaEnabled} from '../lib/free-beta.js';
import {promotionConfig} from '../lib/promotions.js';
import {setup,assertConfigured,checkoutEnabled} from '../lib/server.js';
import {allowance,assist} from '../lib/workspace-assistant.js';
export default function handler(req,res){setup(res);
 if(['account','callback','cron'].includes(req.query?.workspace))return import('../lib/space-api.js').then(m=>m.default(req,res));
 if(req.query?.workspace==='assistant'){
  if(req.method==='GET')return res.status(200).json({enabled:allowance()>0});
  if(req.method==='POST')return assist(req,res);
 }
 if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});let paidAvailable=false;try{assertConfigured();paidAvailable=checkoutEnabled();}catch{}return res.status(200).json({paidAvailable,...(!paidAvailable&&betaEnabled()?{freeBetaAvailable:true}:{}),...(paidAvailable&&Object.keys(promotionConfig()).length?{promotionsAvailable:true}:{}),...(process.env.VERCEL_ENV==='preview'&&paidAvailable?{testMode:true}:{})});}
