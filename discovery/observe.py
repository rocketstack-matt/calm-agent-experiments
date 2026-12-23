import ctypes, json, os, struct, time
from pathlib import Path
os.chdir(Path(__file__).parent)
lib=ctypes.CDLL(None,use_errno=True)
fd=lib.inotify_init1(0)
assert fd>=0
watch={}
def add(d,mask):
    wd=lib.inotify_add_watch(fd,os.fsencode(d),mask)
    assert wd>=0 and wd not in watch
    watch[wd]=d
for d,_,_ in os.walk('desks'):
    add(d,0x20)
add('answers',0x88)
add('.',0x100)
with open('opens.jsonl','x',buffering=1) as log:
    print('Ready:',len(watch),'directories',flush=True)
    while True:
        b=os.read(fd,262144)
        t=time.time_ns()//1000000
        pos=0
        while pos<len(b):
            wd,mask,cookie,size=struct.unpack_from('iIII',b,pos)
            pos+=16
            name=b[pos:pos+size].strip(b'\0').decode()
            pos+=size
            if mask & 0x4000: raise RuntimeError('overflow')
            if mask & 0x40000000 or not name:continue
            d=watch[wd]
            if d=='.':
                if name=='finish':raise SystemExit(0)
                continue
            print(json.dumps([t,d+'/'+name]),file=log)
