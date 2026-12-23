import org.finos.calm.domain.*;
import org.finos.calm.resources.*;
import org.finos.calm.services.*;

// Stop at the store boundary so this check needs neither a clone nor a running Hub.
class VariantProbe {
    static class Observed extends Error {
        final GitHubResourceId id;
        Observed(ResourceId id) { this.id = (GitHubResourceId) id; }
    }

    public static void main(String[] args) {
        var parser = new CalmDocumentParser();
        var resolver = new ResourceIdResolver() {
            public boolean isGitHub() { return true; }
        };
        var service = new MappingControllerService(null, null, null, null, null, null,
                null, null, null, parser, null, resolver) {
            public String getResourceJson(String ns, ResourceType type, ResourceId id, String version) {
                throw new Observed(id);
            }
        };
        var api = new MappingControllerResource(service, resolver, parser, null, null, null);
        for (String path : new String[]{null, "team"}) {
            try {
                api.getResourceVersion("finos", "architectures", "api", "abc1234", path, "v1");
                throw new AssertionError("No lookup");
            } catch (Observed lookup) {
                System.out.println(lookup.id.path() + ":" + lookup.id.variant());
            }
        }
    }
}
