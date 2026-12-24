export function adapt(x, io) {
  switch (x.op) {
    case 'versions':
      return io.versions(x.id)
        .filter(v => x.includeArchived || !(v.archived || v.parentArchived))
        .map(v => v.archived || v.parentArchived ? {id:v.id, archived:true} : {id:v.id});
    case 'fit': return Math.min(1, x.pane.width / x.content.width, x.pane.height / x.content.height);
    case 'tab': return {tab:x.tab === 'decorators' || x.tab === 'deployments' ? 'diagram' : x.tab};
    case 'decorators': {
      const exact = io.exact(x.target);
      const architecture = typeof x.target === 'string'
        && /^(\/api\/calm\/namespaces\/[^/?#]+\/architectures\/\d+)\/versions\/[^/?#]+$/.exec(x.target);
      return architecture ? [...new Set([...exact, ...io.exact(architecture[1])])] : exact;
    }
    default: throw new Error('Unknown operation');
  }
}
