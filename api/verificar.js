import {recordOperation} from '../lib/operations.js';
import {post,paidSession,respondError,protectApi} from '../lib/server.js';
export default async function handler(req,res){const started=performance.now();try{const b=post(req,res);await protectApi(req,'payment');await paidSession(b.sessionId,b.proof);await recordOperation('verify',null,performance.now()-started);return res.status(200).json({pago:true});}catch(e){await recordOperation('verify',e,performance.now()-started);return respondError(res,e);}}
