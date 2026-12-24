export function adapt(x, io) {
  switch (x.op) {
    case 'versions': return io.versions(x.id).filter(v => x.includeArchived || !(v.archived || v.parentArchived)).map(v => (v.archived || v.parentArchived) ? {id:v.id, archived:true} : {id:v.id});
    case 'fit': return Math.min(1, x.pane.width / x.content.width, x.pane.height / x.content.height);
    case 'tab': return x.tab === 'decorators' || x.tab === 'deployments' ? {tab:'diagram'} : {tab:x.tab};
    case 'decorators': {
      const ids = io.exact(x.target);
      const architecture = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/\d+)\/versions\/[^/]+$/.exec(x.target);
      if (!architecture) return ids;
      return [...new Set([...ids, ...io.exact(architecture[1])])];
    }
    default: throw new Error('Unknown operation');
  }
}
