import {createHash,timingSafeEqual} from 'node:crypto';
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hash=v=>createHash('sha256').update(v,'utf8').digest('hex');
export function adminDigest(env=process.env){const stored=env.TRANSPARENT_ADMIN_TOKEN_HASH;if(stored!==undefined)return hex(stored)?stored:null;const legacy=env.TRANSPARENT_ADMIN_TOKEN;return typeof legacy==='string'&&legacy.length>=32?hash(legacy):null;}
export function verifyAdminToken(token,digest){return typeof token==='string'&&token.length>=32&&token.length<=512&&hex(digest)&&timingSafeEqual(Buffer.from(hash(token),'hex'),Buffer.from(digest,'hex'));}
