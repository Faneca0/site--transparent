import {post,paidSession,respondError} from '../lib/server.js';
export default async function handler(req,res){try{const b=post(req,res);await paidSession(b.sessionId,b.proof);return res.status(200).json({pago:true});}catch(e){return respondError(res,e);}}
