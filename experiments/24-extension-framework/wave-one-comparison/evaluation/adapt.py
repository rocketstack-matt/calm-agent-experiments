"""Generate evaluator variants from the frozen suite, never edit a candidate."""
from pathlib import Path
root=Path(__file__).resolve().parent
h=root.parent/'accept/harness'
probe=(root/'probe.mjs').read_text()
keys=probe[probe.index('function keys('):probe.index('async function browser(')]
boundary=(h/'boundaries.mjs').read_text()
boundary=boundary.replace('const m=structuredClone(queue);','const name=process.argv[2];\n'+keys+'const m=structuredClone(queue);')
boundary=boundary.replace('...signing,','...keys(signing),').replace('const installed=(await http(ext)).data.values.find','const cat=(await http(ext)).data; const installed=(Array.isArray(cat)?cat:cat.values).find')
boundary=boundary.replace("/WARN.*command 'remote'/.test(logs())","logs().split('\\n').some(line=>/warn/i.test(line)&&/remote/i.test(line))")
boundary=boundary.replace('JSON.parse(wrapped.content[0].text)','safe(wrapped.content?.[0]?.text)').replace('function route(', 'function safe(s){try{return JSON.parse(s)}catch{return null}}\nfunction route(')
boundary=boundary.replace('text.content[0].text','text.content?.[0]?.text')
boundary=boundary.replace('const {route,dom,ns,scope}=JSON.parse', 'const {route,dom,ns,scope}=JSON.parse')
boundary=boundary.replace("/action=\\[READ\\].*entityType=\\[EXTENSION\\].*outcome=\\[SUCCESS\\].*route=\\[plain\\]/.test(logs())", "logs().split('\\n').some(line=>line.includes('EXTENSION')&&line.includes('SUCCESS')&&line.includes('plain'))")
for d in (root/'scores').iterdir():
    (d/'harness/extra.mjs').write_text(boundary)
    if d.name=='D':
        (d/'harness/unquoted.mjs').write_text(probe.replace('calm.extensions."queue".', 'calm.extensions.queue.').replace("},'probe')","},'unquoted')").replace('/observations.json','/unquoted-observations.json'))
