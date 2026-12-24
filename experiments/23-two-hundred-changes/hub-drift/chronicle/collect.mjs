import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const root=import.meta.dirname,dir=join(root,'packets');
const load=f=>fs.readFileSync(join(root,f),'utf8');
const parse=f=>JSON.parse(load(f));
const commits=load('../history-prep/sources.tsv').trimEnd().split('\n').map(r=>r.split('\t'));
const linked=parse('linked.json');
const c4=join(root,'3728.json');
if(!fs.existsSync(c4)){
  const issue=JSON.parse(execFileSync('gh',['api','graphql','-f','query=query{repository(owner:"finos",name:"architecture-as-code"){issue(number:3728){url createdAt author{login} userContentEdits(first:40){nodes{editedAt diff deletedAt}}}}}'],{encoding:'utf8'})).data.repository.issue;
  const first=issue.userContentEdits.nodes.find(x=>x.editedAt==='2026-11-13T23:39:57Z');
  assert(first&&!first.deletedAt&&first.diff.startsWith('## Feature Proposal'));
  fs.writeFileSync(c4,JSON.stringify({kind:'issue',url:issue.url,at:issue.createdAt,edited:first.editedAt,author:issue.author.login,text:first.diff},null,2)+'\n',{flag:'wx'});
}
for(const id of ['067','068'])(linked[id]??=[]).push(parse('3728.json'));
fs.mkdirSync(dir,{recursive:true});
const counts={},volumes=[];
for(const [index,[sha,parents,date]] of commits.entries()){
  const id=String(index+1).padStart(3,'0');
  const pr=id==='042'?null:parse(`at-merge/${id}.json`);
  const message=execFileSync('git',['show','--no-show-signature','-s','--format=%B',sha],{encoding:'utf8'}).trim();
  const sections=[`Integration ${id} at ${date}\nSource ${sha}\nFirst parent ${parents.split(' ')[0]}\n\n${message}`];
  if(pr){
    assert.equal(pr.sha,sha);
    assert.equal(pr.records[0].kind,'pull request');
    assert(pr.records.some(x=>x.state==='APPROVED'));
    sections.push(`Merge ${pr.merged}. Reviews describe the version being reviewed. Check the merged code. A dismissed review's original state may be unknown.`);
    for(const r of [...pr.records,...(linked[id]||[])]){
      assert(Date.parse(r.at)<=Date.parse(pr.merged)&&(!r.edited||Date.parse(r.edited)<=Date.parse(pr.merged)));
      counts[r.kind]=(counts[r.kind]||0)+1;
      sections.push(`${r.kind} ${r.url} · ${r.author||'unknown'} · ${r.edited||r.at}${r.state?' · '+r.state:''}\n${r.text}`);
    }
  }else sections.push('No matching public pull request. Use the commit and its first-parent diff.');
  if(id==='017')sections.push('The dependency dashboard (#199) has no reliable archived snapshot for this date.');
  const content=sections.join('\n\n---\n\n')+'\n';
  volumes.push(Buffer.byteLength(content));
  const path=join(dir,id+'.txt');
  if(process.argv.includes('--create'))fs.writeFileSync(path,content,{flag:'wx'});
  assert.equal(fs.readFileSync(path,'utf8'),content);
}
assert.equal(commits.length,200);
console.log(counts,'packet bytes',volumes.reduce((a,b)=>a+b,0),'largest',Math.max(...volumes));
