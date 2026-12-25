from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,sys
root=Path(__file__).resolve().parent
h=root.parent/'accept/harness'
template=(h/'release.mjs').read_text()
template=template.replace('fixture,root,sha,jar,ext,serve','fixture,root,sha,jar,ext,serve,seed,ns')
template=template[:template.index(",'calm-extensions/builtin")] + template[template.index('];\n  check(\'release.jar'):]
template=template.replace('async({boot,check,work})=>{', 'async f=>{const {boot,check,work}=f; await seed(f);')
regression=(h/'startup.mjs').read_text()
template=template.replace('async({origin,http})=>{','async({origin,http,tools,call})=>{\n'+regression[regression.index("    check('regression.mcp"):regression.index('  });\n  if(name')])
template=template[:template.index('      const {stdout}')]+'''      const cat=(await http(ext)).data;
      const manifests=Array.isArray(cat)?cat:cat.values??[];
      const views=manifests.flatMap(x=>x.contributes?.['decorator-views']??[]);
      check('release.built-in-views',views.map(x=>x.match?.type).sort(),['control-evaluation','deployment']);
      const ids=manifests.map(x=>x.id);
      const {stdout,code}=await promisify(execFile)(bin,['hub','extensions','list','-c',proxy.url],{cwd:install,env:{PATH:process.env.PATH,HOME:work},timeout:20000}).catch(e=>e);
      check('release.installed-cli',[code??0,ids.every(id=>stdout.includes(id))],[0,true]);
    }finally{proxy.close()}
  });
});
'''
def run(n):
    d=root/'scores'/n
    script=d/'harness/package_check.mjs'
    script.write_text(template)
    with (d/'packaging.log').open('w') as log:
        rc=subprocess.call(['node',script],cwd=d,stdout=log,stderr=subprocess.STDOUT)
    print(n,rc,(d/'packaging.log').read_text()[-380:],flush=True)
with ThreadPoolExecutor(3) as pool:list(pool.map(run,sys.argv[1:]))
