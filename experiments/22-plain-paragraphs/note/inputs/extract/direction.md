# extract: prepare in local

Logical lens responsibilities. Links mean uses for lens delivery. The baseline is the intended starting point, not evidence of implementation.

Commit 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef. Baseline 77cdaa5bf5648a5a17e8b520d6669c733e1d1bc73c43c88f4fc692b865840e60. Spec canvas-local/1 953bb05b6759194233dae1637230f44254dca821788ac236de9414e87dd3e6e5, #/outcome, #/extract. No prerequisites.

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

May modify hub, drawing, c4, ea, delivery, docs, backend. Preserve web-uses-host. Add hub-uses-drawing, backend-uses-drawing.

## Decision index

- [D1 Move ownership of](#d1)
- [D2 No dependency from](#d2)
- [D3 A renderer-only fix](#d3)
- [D4 Preserve both HTTP](#d4)
- [D10 Hub Maven consumes](#d10)

### D1

Move ownership of layout, geometry, styles, reply validation, types, core notation and SVG drawing from Hub to @finos/calm-diagram/lens. Retire the private renderer. One implementation serves both hosts. Keep Hub working unchanged.

### D2

No dependency from the shared renderer back to a host. Accept theme and overlay contributions as inputs. Keep routing, extension calls and decorator behaviour in Hub. Hosts own toolbars, keys and messages. React is a peer for shared components.

### D3

A renderer-only fix must enter the builds and releases of both Hub and VS Code. Check workflow paths and both products’ release selection.

### D4

Preserve both HTTP services. Keep extension.json and notation.json as the sources of truth for both hosts, with no manifest format change. Validate bundled notation. Use the existing diagram-lens reply, never code supplied by an extension at runtime.

### D10

Hub Maven consumes calm-diagram/src/lens/core.json as the single source of core notation. Keep the original classpath and bytes. With the sibling present, process-resources must work even under -Pserver-only. With the source missing, Maven must stop by process-resources and identify the missing core.json. Do not support the experimental Hub-only Docker build. Keep clean npm installs working.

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
      "unchanged Hub"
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
      "lint"
    ]
  }
}
