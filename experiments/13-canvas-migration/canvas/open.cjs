const vscode=require('vscode'),fs=require('node:fs'),path=require('node:path');
exports.run=async()=>{
 const dir=process.env.CANVAS_FIXTURE;
 const file=path.join(dir,'project/shop.architecture.json');
 const doc=await vscode.workspace.openTextDocument(file);
 const editor=await vscode.window.showTextDocument(doc);
 const before=doc.getText(), current=before.replace('OnDiskShop','UnsavedShop');
 await editor.edit(b=>b.replace(new vscode.Range(doc.positionAt(0),doc.positionAt(before.length)),current));
 const events=[];
 const requests=[];
 for(const [owner,key] of [[globalThis,'fetch'],[require('node:http'),'request'],[require('node:https'),'request']]){
  const next=owner[key];
  owner[key]=function(...args){
   const probe={kind:key,canary:false};requests.push(probe);
   const inspect=s=>{if(String(s).includes('UnsavedShop'))probe.canary=true};
   inspect(args[0]);inspect(args[1]?.body);inspect(args[0]?.path);
   const ret=next.apply(this,args);
   if(key==='request')for(const fn of ['write','end']){const send=ret[fn];ret[fn]=function(...data){inspect(data[0]);return send.apply(this,data)}}
   return ret;
  };
 }
 const write=()=>fs.writeFileSync(path.join(dir,'observed.json'),JSON.stringify({dirty:doc.isDirty,unchanged:doc.getText()===current,onDisk:fs.readFileSync(file,'utf8')===before,events,requests,...(doc.getText()!==current?{actual:doc.getText()}:{} )}));
 vscode.workspace.onDidChangeTextDocument(e=>{if(e.document.uri.toString()===doc.uri.toString()&&e.contentChanges.length){
  events.push(process.env.MODE==='audit'?{version:e.document.version,unchanged:e.document.getText()===current,edits:e.contentChanges.map(c=>[c.rangeLength,c.text.length])}:e.document.version);write()
 }});
 if(process.env.MODE==='samples')await vscode.commands.executeCommand('notifications.toggleDoNotDisturbMode');
 await vscode.commands.executeCommand(process.env.CANVAS_COMMAND||'calm.openCanvas',doc.uri);
 if(process.env.MODE==='samples')await vscode.commands.executeCommand('notifications.clearAll');
 write();
 await new Promise(resolve=>{const watcher=fs.watch(dir,()=>{if(fs.existsSync(path.join(dir,'done'))){watcher.close();resolve()}})});
 write();
};
