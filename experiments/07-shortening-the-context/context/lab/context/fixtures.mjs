import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { git } from './context.mjs';

// Object writes go to a private directory. The repository index and worktree stay untouched.
export function sandbox() {
    const scratch = mkdtempSync(join(import.meta.dirname, 'scratch-'));
    const objects = git('rev-parse', '--path-format=absolute', '--git-path', 'objects').trim();
    const dir = join(scratch, 'objects');
    mkdirSync(dir);
    process.env.GIT_INDEX_FILE = join(scratch, 'index');
    process.env.GIT_OBJECT_DIRECTORY = dir;
    process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES = objects;
    process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
    return scratch;
}
export function tree(base, edits) {
    if (!process.env.GIT_INDEX_FILE?.includes('scratch-')) throw Error('Expected isolated index');
    git('read-tree', base);
    for (const [file, source] of Object.entries(edits)) {
        if (source === null) git('update-index', '--force-remove', '--', file);
        else {
            const sha = execFileSync('git', ['hash-object', '-w', '--stdin'], {
                input: source,
                encoding: 'utf8',
            }).trim();
            git('update-index', '--add', '--cacheinfo', '100644', sha, file);
        }
    }
    return git('write-tree').trim();
}
