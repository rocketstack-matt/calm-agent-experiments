// Optional, after building the pinned workspaces. Externalise builtins to count requests,
// not to simulate execution or replace the project's allowlist and browser smoke tests.
import {build} from 'esbuild';
import {isBuiltin} from 'node:module';
import {read} from './index-books.mjs';
const {results}=JSON.parse(read('browser-policy.json'));
const output=[];
for(const {title,line} of results.slice(0,2)){
  const requests=new Set();
  const source=line.includes('/browser')?'browser':'index';
  const row={title,source:`./shared/src/${source}.ts`,errors:[]};
  try{
    await build({stdin:{contents:`export {extractOptions} from '${row.source}'`,resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',write:false,logLevel:'silent',plugins:[{
      name:'requests',setup(b){b.onResolve({filter:/.*/},args=>{
        if(!isBuiltin(args.path))return;
        requests.add(args.path.replace(/^node:/,''));return {path:args.path,external:true};
      })}
    }]});
  }catch(e){if(!e.errors?.length)throw e;row.errors=e.errors.map(x=>x.text).sort();}
  output.push({...row,requests:[...requests].sort()});
}
console.log(JSON.stringify(output,null,2));
