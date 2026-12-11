import {runModelProbe} from '../lib/model-probe.js';
const result=await runModelProbe();
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exitCode=result.status==='disabled'?2:1;
