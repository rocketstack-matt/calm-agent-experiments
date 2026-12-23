package org.finos.calm.resources;

import jakarta.json.bind.JsonbBuilder;
import org.finos.calm.domain.namespaces.NamespaceResourceSummary;
import java.util.List;
import java.util.Set;

/** The unpaged convention from StandardResource, outside the wording of D18. */
public class NextUnpaged {
    public static void main(String[] args) throws Exception {
        try (var json = JsonbBuilder.create()) {
            for (boolean includeArchived : new boolean[]{false, true}) {
                var rows = List.of(new NamespaceResourceSummary("First", "A", 1, 1),
                        new NamespaceResourceSummary("Old", "B", 2, 1),
                        new NamespaceResourceSummary("Last", "C", 3, 1));
                var result = ArchivedItems.visible(rows, NamespaceResourceSummary::getId, includeArchived, () -> Set.of("2"));
                System.out.println(json.toJson(result));
            }
        }
    }
}
