import {researchLegislation} from '../lib/legislation.js';
const results=await researchLegislation('PT','rental','public test');
for(const s of results)console.log(s.id+' '+s.status+' '+s.checkedAt+(s.reason?' · '+s.reason:'')+(s.alternativeReason?' · PGDL '+s.alternativeReason:'')+(s.provider?' · '+s.provider:''));
if(!results.some(s=>s.status==='retrieved'))console.log('::warning::No live legislative text retrieved from this CI runner. Production access must be checked.');
