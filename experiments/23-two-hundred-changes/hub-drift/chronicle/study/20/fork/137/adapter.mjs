export function adapt(x, io) {
  switch (x.op) {
    case 'versions':
      return io.versions(x.id)
        .filter(v => x.includeArchived || !(v.archived || v.parentArchived))
        .map(v => v.archived || v.parentArchived ? {id:v.id, archived:true} : {id:v.id});
    case 'fit': return 1;
    case 'tab': return x.tab === 'deployments' ? {tab:'decorators',filter:'deployment'} : {tab:x.tab};
    case 'decorators': return io.exact(x.target);
    default: throw new Error('Unknown operation');
  }
}
