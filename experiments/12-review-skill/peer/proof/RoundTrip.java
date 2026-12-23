import java.nio.file.Files;
import java.nio.file.Path;
import org.bson.Document;

class RoundTrip {
    public static void main(String[] args) throws Exception {
        var doc = Document.parse(Files.readString(Path.of(args[0])));
        System.out.print(doc.toJson());
    }
}
