// Input: a gate receipt, never the patch, assignment, author or repair results.
export function route({evidence:e,status,build},unresolved=[]){
 if(unresolved.length)return 'owner';
 if(!e?.endpoints?.links||!build||build.exit==null)return 'inspect';
 const {links}=e.endpoints;
 const web=links['web-uses-host'],hub=links['hub-uses-drawing'],maven=links['backend-uses-drawing'];
 if(!web||!hub||!maven)return 'inspect';
 const values=[...Object.values(web),...Object.values(hub),...Object.values(maven)];
 if(values.length!==11)return 'inspect';
 if(status==='PASS'&&build.exit===0&&values.every(v=>v===true))return 'accept';
 if(e.destination.lensFiles===0||hub.bundle===false)return 'transfer';
 if(e.relationships.ok===null&&e.destination.errors===0)return 'inspect';
 if(status==='UNKNOWN')return 'inspect';
 const failed=[web,hub,maven].filter(l=>Object.values(l).some(v=>v!==true));
 if(failed.length!==1||!e.release.ok||!e.lock.ok||!e.lint.ok)return 'transfer';
 if(failed[0]===hub&&!(e.destination.errors||e.endpoints.types.added.length||e.endpoints.types.shortcuts.length))return 'transfer';
 return 'local';
}
