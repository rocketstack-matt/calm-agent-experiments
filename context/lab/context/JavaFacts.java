import java.io.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.tools.*;
import com.sun.source.tree.*;
import com.sun.source.util.*;

// Parse, never compile or run code from the revision under review.
class JavaFacts {
    record Range(long start, long end) {}

    public static void main(String[] args) throws Exception {
        var input = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        var compiler = ToolProvider.getSystemJavaCompiler();
        var sources = new ArrayList<JavaFileObject>();
        var edits = new HashMap<String, List<Range>>();
        for (String line; (line = input.readLine()) != null;) {
            var parts = line.split("\t", -1);
            var source = new String(Base64.getDecoder().decode(parts[2]), StandardCharsets.UTF_8);
            var unit = new SimpleJavaFileObject(URI.create("string:///" + parts[0] + ".java"), JavaFileObject.Kind.SOURCE) {
                public CharSequence getCharContent(boolean ignore) { return source; }
            };
            var ranges = new ArrayList<Range>();
            for (var value : parts[1].split(",")) {
                var pair = value.split(":");
                ranges.add(new Range(Long.parseLong(pair[0]), Long.parseLong(pair[1])));
            }
            sources.add(unit);
            edits.put(unit.getName(), ranges);
        }
        var diagnostics = new DiagnosticCollector<JavaFileObject>();
        var task = (JavacTask) compiler.getTask(null, null, diagnostics,
                List.of("-proc:none", "--release", "21"), null, sources);
        var positions = Trees.instance(task).getSourcePositions();
        for (var unit : task.parse()) {
            var name = unit.getSourceFile().getName();
            var ranges = edits.get(name);
            var methods = new TreeSet<String>();
            var refs = new TreeSet<String>();
            new TreeScanner<Void, Void>() {
                boolean inEditedMethod;
                boolean touches(Tree tree) {
                    var a = positions.getStartPosition(unit, tree);
                    var b = positions.getEndPosition(unit, tree);
                    if (a < 0 || b <= a) return false;
                    var first = unit.getLineMap().getLineNumber(a);
                    var last = unit.getLineMap().getLineNumber(b - 1);
                    return ranges.stream().anyMatch(r -> first <= r.end() && last >= r.start());
                }
                public Void visitImport(ImportTree t, Void v) { return null; }
                public Void visitMethod(MethodTree t, Void v) {
                    if (!touches(t)) return null;
                    methods.add(t.getName().toString());
                    var previous = inEditedMethod;
                    inEditedMethod = true;
                    super.visitMethod(t, v);
                    inEditedMethod = previous;
                    return null;
                }
                public Void visitIdentifier(IdentifierTree t, Void v) {
                    if (inEditedMethod || touches(t)) refs.add(t.getName().toString());
                    return null;
                }
                public Void visitMemberSelect(MemberSelectTree t, Void v) {
                    if (inEditedMethod || touches(t)) refs.add(t.getIdentifier().toString());
                    return super.visitMemberSelect(t, v);
                }
                public Void visitMemberReference(MemberReferenceTree t, Void v) {
                    if (inEditedMethod || touches(t)) refs.add(t.getName().toString());
                    return super.visitMemberReference(t, v);
                }
            }.scan(unit, null);
            var invalid = diagnostics.getDiagnostics().stream().anyMatch(d -> d.getKind() == Diagnostic.Kind.ERROR
                    && (d.getSource() == null || name.equals(d.getSource().getName())));
            System.out.println(name.substring(1, name.length()-5) + "\t" + invalid + "\t"
                    + String.join(",", methods) + "\t" + String.join(",", refs));
        }
    }
}
