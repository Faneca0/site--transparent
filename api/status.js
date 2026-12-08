import {setup,assertConfigured} from '../lib/server.js';
export default function handler(req,res){setup(res);if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});let paidAvailable=false;try{assertConfigured();paidAvailable=process.env.PAID_LAUNCH_APPROVED==='true';}catch{}return res.status(200).json({paidAvailable});}
