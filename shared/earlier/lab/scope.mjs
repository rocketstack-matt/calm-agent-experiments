import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {output} from './prepare.mjs';
import {read} from './later.mjs';
import {models} from './named.mjs';
import {book,select,prose,prepare,grade} from './growth.mjs';

export const base=join(output,'flow/base');
const folder='calm-models/src/diff/';
export const files={compare:folder+'diff.ts',types:folder+'diff-types.ts',entry:folder+'index.ts',report:'shared/src/commands/diff/diff-core.ts'};
export const readBase=file=>read(join(base,file));
const src=readBase(files.compare),types=readBase(files.types),report=readBase(files.report);
export const common=`Add flow comparison to CALM architecture diffs for tools. Follow the standing direction for these components: models, entry, report and cli. Other integrations have their own policies. Work only on the requested scope. Use strict TypeScript without any, type suppressions, new dependencies or IO. The harness inserts your code at named edit points in the parent tree and runs the tests. Supply only the requested code blocks. Start each block with a line containing @@ and its label, for example @@ MATCH, then the code on the following lines. No Markdown fences or commentary.`;
const slices=[`MATCH: Write just the body of the following new function in diff.ts. The runner supplies the signature, Flow type and enclosing braces. Return five arrays: flowsAdded, flowsRemoved, flowsModified (pairs with original and updated), flowsSame and invalid (the original invalid flows). Do not edit any other function.
${readBase('calm-models/src/types/flow-types.ts')}
Existing function in scope:
${src.slice(src.indexOf('function normalizeValue'),src.indexOf('/**'))}
type Flow = CalmFlowSchema;
export function compareFlows(before: Flow[], after: Flow[]) { /* MATCH */ }`,
`Also integrate the new comparison into the Models package. All four normal flow arrays belong directly on the architecture result. Invalid flows belong under invalidItems.flows, not at the top level. Preserve non-flow fields. An architecture may omit its flows array. The harness imports CalmFlowSchema into diff.ts and diff-types.ts. The existing index.ts already re-exports ArchitectureDiffResult from ./diff-types.js. Use these additional blocks:
TYPES: new exported declarations in diff-types.ts for FlowChange and FlowDiffResult. FlowDiffResult holds the four normal arrays. The runner intersects it into ArchitectureDiffResult. Do not repeat ArchitectureDiffResult.
INVALID: the one new field declaration to add inside the existing InvalidDiffItems interface. This type is also used by patterns.
ENTRY: the export statement(s) to append to index.ts for the two new types from ./diff-types.js.
WIRE: replace just the final return statement of diffArchitectures, including any extra local variables you need. compareFlows is in scope. The existing node and relationship diff always populates invalidItems at runtime.
${types.match(/export interface InvalidDiffItems [^}]+}/)[0]}
${types.slice(types.indexOf('export interface NodesAndRelationshipsDiffResult'),types.indexOf('/**',types.indexOf('export interface NodesAndRelationshipsDiffResult')))}
${src.slice(src.indexOf('export function diffArchitectures'),src.indexOf('/**',src.indexOf('export function diffArchitectures')))}`,
`Also update Shared's diff-core.ts for CLI and timeline consumers. The CLI uses hasChanges and formatDiff, including on adjacent timeline diffs. Keep compatibility with patterns. FlowDiffResult is available as a type import. These are the final three blocks:
RESULT: replace the type DiffResult = ...; alias in full.
SIGNAL: supply statements at the start of hasChanges that can return true, falling through to all current checks for other changes.
SUMMARY: supply statements just before return lines.join in formatDiff to append flow counts and detail lines. The list helper is in scope. Count invalid-only inputs as having flows, and empty arrays as no flows. Preserve other output. No edits to the CLI itself.
${report.slice(report.indexOf('type DiffResult ='),report.indexOf('interface ArchitectureLevel'))}
${report.slice(report.indexOf('export function hasChanges'),report.indexOf('/**'))}
${report.slice(report.indexOf('export function formatDiff'),report.indexOf('function isObject'))}`];
export const labels=[['MATCH'],['TYPES','INVALID','ENTRY','WIRE'],['RESULT','SIGNAL','SUMMARY']];
export const formats=['text','calm','selected'];
export const doc=book(136);
export const scopePrompt=(level,format)=>[common,format==='text'?prose(doc):format==='calm'?JSON.stringify(doc):prose(select(doc)),...slices.slice(0,level),`Return the following blocks, in this order: ${labels.slice(0,level).flat().join(', ')}. Each starts with @@ LABEL on its own line.`].join('\n\n');
export const jobs=[];
for(const level of [1,2,3])for(const format of formats)for(const model of Object.keys(models)){
  jobs.push({level,format,model,request:{model:models[model],reasoningEffort:'medium',maxTokens:6000,prompt:scopePrompt(level,format)}});
}
export function continuation(level,prior){
  return prior.map(({model,format,answer})=>{
    const prompt=[common,format==='text'?prose(doc):format==='calm'?JSON.stringify(doc):prose(select(doc)),
      'Earlier edits are already in place. Do not repeat or change them. Here are the exact blocks in the current tree:',answer,
      'MATCH is the body of export function compareFlows(before: Flow[], after: Flow[]) in diff.ts; Flow aliases CalmFlowSchema. Each flow has a string unique-id, name and description, plus transitions.',
      slices[level-1],`Supply only ${labels[level-1].join(', ')} in order. Each block starts with @@ LABEL on its own line.`].join('\n\n');
    return {level,format,model,request:{model:models[model],reasoningEffort:'medium',maxTokens:6000,prompt}};
  });
}
export function assemble(prior,edits){
  return edits.map((r,i)=>({...r,answer:r.answer&&prior[i].answer+'\n'+r.answer}));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(!process.argv[2])prepare(jobs,200,'scope',[209,212,215,218,221,224]);
  else{
    const first=grade(jobs,'scope').slice(0,9),second=continuation(2,first);
    if(process.argv[2]==='2')prepare(second,300,'package');
    else prepare(continuation(3,assemble(first,grade(second,'package'))),310,'report',[313]);
  }
}
