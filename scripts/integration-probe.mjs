import {inspectIntegrations} from '../lib/integration-probe.js';
if(process.env.TRANSPARENT_ALLOW_READONLY_PROBE!=='true'){
 console.error('Read-only probe disabled. Explicitly set TRANSPARENT_ALLOW_READONLY_PROBE=true in a trusted test environment. Never commit credentials.');
 process.exitCode=2;
}else{
 const result=await inspectIntegrations();
 console.log(JSON.stringify(result,null,2));
 if(!result.allReachable)process.exitCode=1;
}
