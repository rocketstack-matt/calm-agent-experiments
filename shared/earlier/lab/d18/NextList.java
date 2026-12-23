package org.finos.calm.resources;

import jakarta.json.bind.JsonbBuilder;
import org.finos.calm.domain.namespaces.NamespaceResourceSummary;
import org.finos.calm.store.PageRequest;

import java.util.List;
import java.util.Set;

/** A new resource written using the pre-change ArchitectureResource calling convention. */
public class NextList {
    public static void main(String[] args) throws Exception {
        try (var json = JsonbBuilder.create()) {
            for (boolean includeArchived : new boolean[]{false, true}) {
                var rows = List.of(new NamespaceResourceSummary("First", "A", 1, 1),
                        new NamespaceResourceSummary("Old", "B", 2, 1),
                        new NamespaceResourceSummary("Last", "C", 3, 1));
                var result = ArchivedItems.visiblePage(new PageRequest(2, 0), includeArchived,
                        () -> Set.of("2"), NamespaceResourceSummary::getId, request -> request.apply(rows));
                System.out.println(json.toJson(result));
            }
        }
    }
}
