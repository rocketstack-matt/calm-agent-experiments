// Independent observation: collect declarations, never read the expected paths.
const ts = require('typescript');
const { join, relative } = require('node:path');
const { readFileSync, readdirSync } = require('node:fs');
module.exports = function declarations(base, roots) {
    const found = new Map();
    for (const root of roots) {
        const dir = join(base, root);
        for (const file of readdirSync(dir, { recursive: true }).sort()) {
            if (
                !/\.tsx?$/.test(file) ||
                /(?:^|\/)(?:__tests__|__mocks__|fixtures|node_modules)\/|\.(?:d|spec|test)\.tsx?$/.test(
                    file
                )
            )
                continue;
            const path = join(dir, file);
            const source = ts.createSourceFile(
                path,
                readFileSync(path, 'utf8'),
                ts.ScriptTarget.Latest
            );
            if (source.parseDiagnostics.length)
                throw Error('Cannot parse ' + path);
            for (const st of source.statements) {
                const names = ts.isVariableStatement(st)
                    ? st.declarationList.declarations
                          .filter(
                              (d) =>
                                  d.initializer &&
                                  (ts.isArrowFunction(d.initializer) ||
                                      ts.isFunctionExpression(d.initializer))
                          )
                          .map((d) => d.name.text)
                    : (ts.isFunctionDeclaration(st) ||
                            ts.isClassDeclaration(st)) &&
                        st.name
                      ? [st.name.text]
                      : [];
                for (const name of names)
                    if (name) {
                        if (!found.has(name)) found.set(name, new Set());
                        found.get(name).add(relative(base, path));
                    }
            }
        }
    }
    return Object.fromEntries([...found].map(([k, v]) => [k, [...v].sort()]));
};
