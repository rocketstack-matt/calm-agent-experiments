# finish: activate in local

Logical lens responsibilities. Links mean uses for lens delivery. The baseline is the intended starting point, not evidence of implementation.

Commit 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef. Baseline 6788aa364fa38e749603ef1fde3477a0b760c98cbaa3782cca8092b6fa6cf8bf. Spec canvas-local/1 953bb05b6759194233dae1637230f44254dca821788ac236de9414e87dd3e6e5, #/outcome, #/finish. No prerequisites.

## Components

- hub: Hub UI
- drawing: calm-diagram
- host: VS Code extension host
- web: Canvas webview
- c4: C4 extension
- ea: ea-layers extension
- delivery: Build and release automation
- docs: User documentation
- backend: Hub Maven build

May modify hub, drawing, host, web, c4, ea, delivery, docs, backend. Preserve web-uses-host, hub-uses-drawing, backend-uses-drawing, web-uses-drawing, host-uses-c4. Add host-uses-ea.

## Decision index

- [D1 Move ownership of](#d1)
- [D2 No dependency from](#d2)
- [D3 A renderer-only fix](#d3)
- [D4 Preserve both HTTP](#d4)
- [D5 The existing optional](#d5)
- [D6 Run the C4](#d6)
- [D7 Resolve c4.mapping like](#d7)
- [D8 Exchange typed messages,](#d8)
- [D9 Use the same](#d9)
- [D10 Hub Maven consumes](#d10)
- [D11 A local mapping](#d11)

### D1

Move ownership of layout, geometry, styles, reply validation, types, core notation and SVG drawing from Hub to @finos/calm-diagram/lens. Retire the private renderer. One implementation serves both hosts. Keep Hub working unchanged.

### D2

No dependency from the shared renderer back to a host. Accept theme and overlay contributions as inputs. Keep routing, extension calls and decorator behaviour in Hub. Hosts own toolbars, keys and messages. React is a peer for shared components.

### D3

A renderer-only fix must enter the builds and releases of both Hub and VS Code. Check workflow paths and both products’ release selection.

### D4

Preserve both HTTP services. Keep extension.json and notation.json as the sources of truth for both hosts, with no manifest format change. Validate bundled notation. Use the existing diagram-lens reply, never code supplied by an extension at runtime.

### D5

The existing optional Canvas feature system and canvas slot own a read-only lens switcher. The webview draws with the shared renderer. Disable changes to the underlying canvas while viewing a lens. Prefer ELK in a worker, with a main-thread fallback if unsupported.

### D6

Run the C4 extension’s lens function in the extension host and reuse it in its HTTP service. Read the open unsaved document and local linked detailed architectures. Preserve level, scope and selection by CALM ID.

### D7

Resolve c4.mapping like docify: workspace config, applicable connected Hub namespace default, then built-in default. No new setting. Resolve mapping extensions locally for local files. Keep the HTTP service’s host restrictions.

### D8

Exchange typed messages, not projection logic in the webview. Use only bundled first-party lenses. No direct service calls, remote lenses, file writes or transmission of architecture data in this phase.

### D9

Use the same route for ea-layers as C4. Run the extension’s lens function in the host and retain its HTTP wrapper. Document both lenses in the VS Code, C4 and extensions guides.

### D10

Hub Maven consumes calm-diagram/src/lens/core.json as the single source of core notation. Keep the original classpath and bytes. With the sibling present, process-resources must work even under -Pserver-only. With the source missing, Maven must stop by process-resources and identify the missing core.json. Do not support the experimental Hub-only Docker build. Keep clean npm installs working.

### D11

A local mapping that inherits from a second local file (absolute file URI) must have the same effect as the merged mapping. For example a rule that hides actors must work both ways.

## Example

{
  "control": "parity",
  "given": {
    "document": "A single unsaved service called Orders",
    "hub": "offline for Canvas",
    "build": {
      "consumer": "backend-uses-drawing",
      "source": "calm-diagram/src/lens/core.json",
      "profile": "server-only"
    }
  },
  "expect": {
    "views": [
      "unchanged Hub",
      "local C4",
      "local Layers"
    ],
    "changedFile": false,
    "documentSent": false,
    "classpath": "META-INF/calm-extensions/notations/core.json",
    "absent": "reject-with-diagnostic",
    "checks": [
      "notation",
      "lock",
      "release",
      "relationships",
      "regression",
      "lint",
      "editor"
    ]
  }
}
