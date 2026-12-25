// Post-hoc observer. Capture references to a named API, including assignment to a local alias.
const { test, variants, receipt, directories } = require('./holdout.cjs');
const { join, relative } = require('node:path');
const { readdirSync, readFileSync } = require('node:fs');
const ts = require('typescript');
const { sha } = require('../runner.cjs');
function uses(dir, roots, object, property) {
    const sites = [];
    for (const root of roots)
        for (const rel of readdirSync(join(dir, root), {
            recursive: true,
        }).sort()) {
            if (
                !/\.tsx?$/.test(rel) ||
                /(?:^|\/)(?:__tests__|__mocks__|fixtures|node_modules)\/|\.(?:d|spec|test)\.tsx?$/.test(
                    rel
                )
            )
                continue;
            const path = join(dir, root, rel);
            const file = ts.createSourceFile(
                path,
                readFileSync(path, 'utf8'),
                ts.ScriptTarget.Latest
            );
            if (file.parseDiagnostics.length)
                throw Error('Cannot parse ' + path);
            function visit(node) {
                if (
                    ts.isPropertyAccessExpression(node) &&
                    ts.isIdentifier(node.expression) &&
                    node.expression.text === object &&
                    node.name.text === property
                )
                    sites.push(
                        relative(dir, path) +
                            ':' +
                            (1 +
                                file.getLineAndCharacterOfPosition(
                                    node.getStart(file)
                                ).line)
                    );
                ts.forEachChild(node, visit);
            }
            visit(file);
        }
    return sites;
}
const policy = test(
    'effects',
    { object: 'process', property: 'exit' },
    { under: 'cli/src/' }
);
for (const [id, dir] of Object.entries(variants)) {
    const original = JSON.parse(
        readFileSync(join(__dirname, '../receipts/ownership', id + '.json'))
    );
    const source = {
        ...original.source,
        collector: sha(readFileSync(__filename)),
    };
    const { object, property } = policy.cases[0][1].given;
    receipt(
        'effects',
        id,
        policy,
        source,
        uses(dir, directories, object, property)
    );
}
