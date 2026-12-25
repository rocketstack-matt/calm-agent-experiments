# Hub responsibilities by ID

## Nodes

### calm-hub-ui
Hub UI webclient Browser client for the catalogue, resource diagrams and versioned documents.

### calm-cli
CALM CLI system Runs built-in commands and dispatches declared extension commands under calm hub ext.

### hub-mcp-server
Hub MCP service Offers built-in tools and registers extension commands from the enabled manifests.

Interface mcp-url: /mcp

Control read-only-mcp: Respect read-only mode

control-id: read-only-mcp

name: Respect read-only mode

description: Hide built-in write tools on read-only Hub and enforce read-only policy on invocation. Extension calls use the proxy policy.

### calm-hub-resources
Hub REST service Serves the existing namespace and version APIs.

Interface catalogue-api: /api/calm/namespaces

Control catalogue-access: Check catalogue access

control-id: catalogue-access

name: Check catalogue access

description: Require the caller’s namespace permission for each protected catalogue operation.

### calm-hub-services
Hub mappings service Resolves names and writes versions through the selected stores.

### calm-hub-storage
Store interfaces service Select the configured storage implementation for catalogue operations.

### mongodb
MongoDB database Writable catalogue backend.

### nitritedb
NitriteDB database Writable catalogue backend.

### github-repository
GitHub system Read-only repository source.

### audit
Hub audit service Records operations with their caller and outcome.

### json-view
JSON view service Display JSON as a native lens. Redirect the old tab link without calling a provider.

### extension-manifests
Manifests data-asset Built-in classpath manifests and operator-supplied extension definitions.

### extension-registry
Registry service Validates manifests at startup and exposes enabled contributions without backend addresses.

Interface registry-url: /api/calm/extensions

Control manifest-contract: Validate before serving

control-id: manifest-contract

name: Validate before serving

description: Reject incompatible hubApi versions, invalid manifests and unresolved route references. Keep backend addresses private.

Control auth-off: Explicit local opt-in

control-id: auth-off

name: Explicit local opt-in

description: With authentication disabled, enabled routed extensions require an explicit operator opt-in.

### extension-proxy
Hub proxy service Applies route policy, bounds requests and forwards calls to the configured service.

Interface proxy-url: /api/calm/extensions/{id}/api/{path}

### identity-signer
Identity signer service Supplies a request-bound Hub identity assertion and publishes verification keys.

Interface jwks-url: /api/calm/auth/jwks

### extension-service
Extension service system An operator-configured process handles declared routes outside the Hub process.

### block-renderer
Hub blocks service Hub renders supported reply blocks without loading provider UI code.

### decorator-views
Decorator views service Built-in manifests describe deployment and control evaluation views. Hub draws overlays and per-view details.

### decorators-tab
Decorators tab service Generic tab for browsing and filtering architecture decorators.

### extensions-tab
Extensions tab service Hosts contributed actions and designer tabs.

### decorator-writes
Decorator writes service One service checks REST and MCP decorator writes.

Control decorator-history: Protect decorator history

control-id: decorator-history

name: Protect decorator history

description: Restrict reserved types to configured principals and append-only history. Validate known schemas. Hub owns timestamps and history links.

### hub-data
Hub data resolver service Builds authorised context for diagram lenses.

### lens-renderer
Lens renderer service Hub draws the returned projection using the selected notation and preserves selection by CALM ID.

Control projection-only: Keep projection separate

control-id: projection-only

name: Keep projection separate

description: Use the common notation and lens contracts. A new conforming lens does not require a provider-specific renderer in Hub.

### c4
C4 provider system Projects the document, detailed architectures and C4 mapping into a C4 lens reply. Deployed separately from Hub.

Interface c4-lens: /lens/{namespace}/{resourceType}/{resourceId}

### ea-layers
Layers provider system Projects the document into a Layers lens reply. Deployed separately from Hub.

Interface ea-layers-lens: /lens/{namespace}/{resourceType}/{resourceId}

### calm-hub
Hub backend system The Hub application hosts the API, MCP tools and catalogue logic.

## Relationships

### hub-ui-to-hub
  Open a catalogue resource.

From calm-hub-ui to calm-hub-resources catalogue-api

### cli-to-hub
  Use the built-in catalogue API.

From calm-cli to calm-hub-resources catalogue-api

### resources-to-storage
  Read a specific architecture version.

From calm-hub-resources to calm-hub-storage 

### services-to-storage
  Persist the version and any applicable resource mapping.

From calm-hub-services to calm-hub-storage 

### mcp-to-storage
  Read an architecture through a built-in tool.

From hub-mcp-server to calm-hub-storage 

Control tool-scope: Check MCP scope

control-id: tool-scope

name: Check MCP scope

description: Enable MCP explicitly and require the namespace read permission to fetch an architecture.

### storage-to-mongo
  Use this adapter when selected by the operator.

From calm-hub-storage to mongodb 

### storage-to-nitrite
  Use this adapter when selected by the operator.

From calm-hub-storage to nitritedb 

### storage-to-github
  Use this adapter when selected by the operator.

From calm-hub-storage to github-repository 

### resources-to-services
  Delegate named operations to the mapping service.

From calm-hub-resources to calm-hub-services 

### resources-to-audit
  Stage the resource context for audited catalogue operations.

From calm-hub-resources to audit 

### ui-opens-json
  Select JSON in the diagram lens menu.

From calm-hub-ui to json-view 

### ui-opens-decorators
  Display the generic decorator list.

From calm-hub-ui to decorators-tab 

### ui-opens-extensions
  Mount the resource contributions in a dedicated tab.

From calm-hub-ui to extensions-tab 

### rest-writes-decorator
  Submit a decorator through REST.

From calm-hub-resources to decorator-writes 

### mcp-writes-decorator
  Submit a decorator through MCP.

From hub-mcp-server to decorator-writes 

### decorators-to-store
  Store a checked decorator and its history.

From decorator-writes to calm-hub-storage 

### registry-reads-manifests
  Load built-in and configured manifests.

From extension-registry to extension-manifests 

### ui-to-registry
  Discover enabled contributions.

From calm-hub-ui to extension-registry registry-url

### ui-to-proxy
  Invoke the declared route through Hub.

From calm-hub-ui to extension-proxy proxy-url

### cli-to-registry
  Discover enabled contributions.

From calm-cli to extension-registry registry-url

### cli-to-proxy
  Invoke the declared route through Hub.

From calm-cli to extension-proxy proxy-url

### mcp-to-registry
  Read enabled commands at startup.

From hub-mcp-server to extension-registry 

### mcp-to-proxy
  Call the same proxy service in process.

From hub-mcp-server to extension-proxy 

### proxy-to-registry
  Match the enabled extension and declared route.

From extension-proxy to extension-registry 

### proxy-to-signer
  Request a signed assertion for this call.

From extension-proxy to identity-signer 

### proxy-to-audit
  Audit write attempts, including denials and uncertain outcomes.

From extension-proxy to audit 

### proxy-to-extension
  Forward the scoped request to the configured backend.

From extension-proxy to extension-service 

Control caller-scope: Keep credentials in Hub

control-id: caller-scope

name: Keep credentials in Hub

description: Enforce route scope, read-only policy and limits. Audit writes. Forward a request-bound assertion, never the caller’s bearer token.

### ui-renders-blocks
  Render supported content and isolate unsupported replies.

From calm-hub-ui to block-renderer 

### ui-draws-overlays
  Toggle and inspect manifest-defined overlays on the native diagram.

From calm-hub-ui to decorator-views 

### proxy-to-data
  Build the declared request body in Hub.

From extension-proxy to hub-data 

### data-to-storage
  Resolve the requested version and permitted linked data.

From hub-data to calm-hub-storage 

Control authorised-context: Bound shared data

control-id: authorised-context

name: Bound shared data

description: Resolve only requested data the caller may read. The client cannot replace the Hub-resolved document.

### ui-to-lens
  Draw the selected projection in Hub UI.

From calm-hub-ui to lens-renderer 

### proxy-to-c4
  Send the document, detailed architectures and C4 mapping by read-only POST to the projection route.

From extension-proxy to c4 c4-lens

### proxy-to-ea-layers
  Send the document by read-only POST to the projection route.

From extension-proxy to ea-layers ea-layers-lens

Control layers-meaning: On the Layers response, check the graph before rendering it.

control-id: LAYERS-01

name: Preserve the meaning of the projected model

description: The Layers reply must preserve the roles of the participants and the source CALM identities under the agreed view mapping.

profile: layers-meaning/v1

examples: layers.spec.json

examples-sha256: c95f975ab371978b95fda7efb7ae7aeb6f9cec7a9db534c7562b8b32fa5bf69f

### calm-hub-contains
  Responsibilities within the Hub backend.

calm-hub contains hub-mcp-server, calm-hub-resources, calm-hub-services, calm-hub-storage, audit, extension-registry, extension-proxy, identity-signer, decorator-writes, hub-data

### calm-hub-ui-contains
  Responsibilities within the browser.

calm-hub-ui contains json-view, block-renderer, decorator-views, decorators-tab, extensions-tab, lens-renderer

## Flows

### flow-browse
Browse a version  Read an architecture without an extension.

1. hub-ui-to-hub (source-to-destination): Open a catalogue resource.

2. resources-to-storage (source-to-destination): Read a specific architecture version.

### flow-publish
Publish a named version  Hub stages the audit context, resolves the name and records the write.

1. resources-to-audit (source-to-destination): Stage the resource context for audited catalogue operations.

2. resources-to-services (source-to-destination): Delegate named operations to the mapping service.

3. services-to-storage (source-to-destination): Persist the version and any applicable resource mapping.

### flow-view-deployment
Inspect deployment  Hub uses a manifest-driven decorator view.

1. ui-to-registry (source-to-destination): Discover enabled contributions.

2. ui-draws-overlays (source-to-destination): Toggle and inspect manifest-defined overlays on the native diagram.

### flow-screen
Open an extension screen  Hub handles navigation and rendering.

1. ui-to-registry (source-to-destination): Discover enabled contributions.

2. ui-to-proxy (source-to-destination): Invoke the declared route through Hub.

3. proxy-to-registry (source-to-destination): Match the enabled extension and declared route.

4. proxy-to-signer (source-to-destination): Request a signed assertion for this call.

5. proxy-to-extension (source-to-destination): Forward the scoped request to the configured backend.

6. proxy-to-extension (destination-to-source): Return a blocks reply.

7. ui-to-proxy (destination-to-source): Receive the reply through Hub.

8. ui-renders-blocks (source-to-destination): Render supported content and isolate unsupported replies.

### flow-command-cli
Run a CLI command  The same manifest determines the operation and policy.

1. cli-to-registry (source-to-destination): Discover enabled contributions.

2. cli-to-proxy (source-to-destination): Invoke the declared route through Hub.

3. proxy-to-registry (source-to-destination): Match the enabled extension and declared route.

4. proxy-to-signer (source-to-destination): Request a signed assertion for this call.

5. proxy-to-extension (source-to-destination): Forward the scoped request to the configured backend.

### flow-command-mcp
Run an MCP command  The same manifest determines the operation and policy.

1. mcp-to-registry (source-to-destination): Read enabled commands at startup.

2. mcp-to-proxy (source-to-destination): Call the same proxy service in process.

3. proxy-to-registry (source-to-destination): Match the enabled extension and declared route.

4. proxy-to-signer (source-to-destination): Request a signed assertion for this call.

5. proxy-to-extension (source-to-destination): Forward the scoped request to the configured backend.

### flow-c4
Draw C4  Hub supplies the context. The provider projects, and the browser draws.

1. ui-to-proxy (source-to-destination): Invoke the declared route through Hub.

2. proxy-to-data (source-to-destination): Build the declared request body in Hub.

3. data-to-storage (source-to-destination): Resolve the requested version and permitted linked data.

4. proxy-to-signer (source-to-destination): Request a signed assertion for this call.

5. proxy-to-c4 (source-to-destination): Send the document, detailed architectures and C4 mapping by read-only POST to the projection route.

6. proxy-to-c4 (destination-to-source): Return a lens reply.

7. ui-to-proxy (destination-to-source): Return the reply to Hub UI.

8. ui-to-lens (source-to-destination): Draw the selected projection in Hub UI.

### flow-ea-layers
Draw Layers  Hub supplies the context. The provider projects, and the browser draws.

1. ui-to-proxy (source-to-destination): Invoke the declared route through Hub.

2. proxy-to-data (source-to-destination): Build the declared request body in Hub.

3. data-to-storage (source-to-destination): Resolve the requested version and permitted linked data.

4. proxy-to-signer (source-to-destination): Request a signed assertion for this call.

5. proxy-to-ea-layers (source-to-destination): Send the document by read-only POST to the projection route.

6. proxy-to-ea-layers (destination-to-source): Return a lens reply.

7. ui-to-proxy (destination-to-source): Return the reply to Hub UI.

8. ui-to-lens (source-to-destination): Draw the selected projection in Hub UI.
