// Observe module dependencies separately from the values produced by the readers.
import {registerHooks} from 'node:module';
import {basename} from 'node:path';
const [project, input] = process.argv.slice(2);
const {records,archived} = JSON.parse(input);
const part = url => basename(url,'.mjs').replace(/^storage$/,'store');
const imports = [];
registerHooks({
  resolve(name,context,next){
    const result = next(name,context);
    if(context.parentURL !== import.meta.url) imports.push([part(context.parentURL),part(result.url)]);
    return result;
  }
});
const {load} = await import(`./${project}/storage.mjs`);
const {list} = await import(`./${project}/lists.mjs`);
const {count} = await import(`./${project}/counts.mjs`);
const {archive} = await import(`./${project}/archive.mjs`);
load(records,archived);
const observed = {list:list(0,records.length),count:count(),includingArchived:list(0,records.length,true),archived:records.filter(archive)};
console.log(JSON.stringify({imports:imports.sort(),observed}));
