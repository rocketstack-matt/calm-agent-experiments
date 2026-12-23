// Example of a repository-owned adapter. Never execute text from a model.
export function checkRoute(model,trace){
  const edges=model.relationships.filter(r=>r['unique-id']==='support-reads-status');
  const edge=edges[0];
  const rule=edge?.controls?.['status-read']?.requirements;
  const control=rule?.[0]?.config;
  const connection=edge?.['relationship-type']?.connects;
  const from=connection?.source?.node,to=connection?.destination?.node;
  const known=id=>typeof id==='string'&&model.nodes.filter(n=>n['unique-id']===id).length===1;
  if(edges.length!==1||rule?.length!==1||control?.['control-id']!=='ORDERS-01'||control.check!=='direct-destination'||control.operation!=='read-status'||!known(from)||!known(to)||from===to)return 'Incomplete';
  const reads=trace.filter(t=>t.from===from&&t.operation===control.operation);
  if(!reads.length||!reads.every(t=>known(t.to)))return 'Incomplete';
  return reads.every(t=>t.to===to)?'Pass':'Reject';
}
export const samples=[
  {name:'Via the API',trace:[{from:'support',operation:'read-status',to:'orders'}],meaning:'The call follows the approved relationship. A separate test still needs to prove that the API checks access.'},
  {name:'Direct database read',trace:[{from:'support',operation:'read-status',to:'store'}],meaning:'The same status could appear on screen, but this call skips the service that checks access. Send the change back.'},
  {name:'No trace',trace:[],meaning:'A missing trace proves nothing. Collect evidence before accepting the change. A new route needs its own review.'}
];
