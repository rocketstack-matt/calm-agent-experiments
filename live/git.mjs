import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {dir,inherited,input,output,read,revision,sha} from './audit.mjs';

export const lens = 'calm-diagram/src/lens/';
export const allowed = path => /^calm-diagram\/src\/lens\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.tsx?$/.test(path);
const split = bytes => bytes.toString().split('\0').filter(Boolean);
const git = (cwd,args,env={},data) => execFileSync('git',['--no-optional-locks',...args],{
    cwd, input:data, env:{PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',...env},
    maxBuffer:16e6, stdio:['pipe','pipe','pipe']
});

// Neither the worker's index nor the source checkout is a scratch area.
function privateIndex(cwd,fn) {
    const tmp = fs.mkdtempSync(join(dir,'../index-'));
    try {
        const env = {GIT_INDEX_FILE:join(tmp,'index'), GIT_OBJECT_DIRECTORY:tmp,
            GIT_ALTERNATE_OBJECT_DIRECTORIES:fs.realpathSync(join(cwd,'.git/objects'))};
        const run = (args,data) => git(cwd,args,env,data);
        const writeTree = () => run(['write-tree']).toString().trim();
        const apply = path => {
            run(['read-tree',revision]);
            run(['apply','--cached','--whitespace=nowarn','-'],read(path));
            return writeTree();
        };
        assert.equal(run(['rev-parse','HEAD']).toString().trim(),revision,'Wrong Git base');
        assert.equal(apply(input),inherited,'Wrong T05 tree');
        return fn(run,writeTree,apply);
    } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}

function describe(run,tree) {
    const paths = split(run(['diff','--no-renames','--name-only','-z',inherited,tree]));
    assert(paths.every(allowed),'Change outside the ticket scope');
    const files = id => Object.fromEntries(split(run(['ls-tree','-r','--name-only','-z',id,'--',lens]))
        .filter(allowed).map(path=>[path,sha(run(['show',`${id}:${path}`]))]));
    return {tree, paths, initial:files(inherited), final:files(tree),
        patch:run(['diff','--binary','--full-index',revision,tree]),
        delta:run(['diff','--binary','--full-index','--no-renames',inherited,tree])};
}

export function snapshot(cwd) {
    assert.equal(sha(git(cwd,['diff','--cached','--binary','--full-index','HEAD'])),sha(read(input)),'Staged T05 changed');
    assert.equal(sha(fs.readFileSync(join(cwd,'sandbox/ticket.md'))),sha(read('inputs/ticket.md')),'Ticket changed');
    return privateIndex(cwd,(run,writeTree)=>{
        const changed = [...split(run(['diff','--name-only','-z','--no-renames'])),
            ...split(run(['ls-files','--others','--exclude-standard','-z']))];
        assert(changed.every(allowed),'Out-of-scope path; refusing to collect bytes');
        run(['add','-A','--',lens]);
        const result = describe(run,writeTree());
        assert(!/-----BEGIN [^\n]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-[a-zA-Z0-9_-]{12})[a-zA-Z0-9_-]{12}|(?:password|api[_-]?key|secret)\s*[:=]\s*["']/i.test(result.delta.toString()),'Potential credential; refusing to retain patch');
        return result;
    });
}

export function replayTrees(capture,initial,final) {
    privateIndex(resolve('sandbox/canvas-routing/base'),(run,_,apply)=>{
        const result = describe(run,apply(output));
        assert.equal(result.tree,capture.tree,'Replayed output tree differs');
        assert.deepEqual(result.paths,capture.paths,'Replayed paths differ');
        assert.deepEqual(result.initial,initial,'Different inherited file hashes');
        assert.deepEqual(result.final,final,'Different final file hashes');
        assert.equal(sha(result.patch),sha(read(output)),'Different full patch');
        assert.equal(sha(result.delta),sha(read('delta.patch')),'Different maintenance patch');
    });
}
