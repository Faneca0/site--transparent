import {setup} from '../lib/server.js';import {merchantPublic} from '../lib/merchant.js';
export default function handler(req,res){setup(res);if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});return res.status(200).json({merchant:merchantPublic()});}
