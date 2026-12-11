import {inspectPublicSite} from '../lib/seo-probe.js';
const result=await inspectPublicSite();
console.log(JSON.stringify(result,null,2));
console.log('Public HTTP checks only; consult verified Search Console and Bing Webmaster Tools for actual index status.');
if(!result.ok)process.exitCode=1;
