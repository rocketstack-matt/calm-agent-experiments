# extract: prepare in local

Logical lens responsibilities. Links mean uses for lens delivery. The baseline is the intended starting point, not evidence of implementation.

Commit 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef. Baseline 19d314a774c5583c20df7547325e46dd8ac5d2baef60e064d913505743149139. Spec canvas-local/1 953bb05b6759194233dae1637230f44254dca821788ac236de9414e87dd3e6e5, #/outcome, #/extract. No prerequisites.

## Components

- hub: Hub UI
- drawing: calm-diagram
- host: VS Code extension host
- web: Canvas webview
- c4: C4 extension
- ea: ea-layers extension
- delivery: Build and release automation
- docs: User documentation

May modify hub, drawing, c4, ea, delivery, docs. Preserve web-uses-host. Add hub-uses-drawing.

## Decision index

- [D1 Move ownership of](#d1)
- [D2 No dependency from](#d2)
- [D3 A renderer-only fix](#d3)
- [D4 Preserve both HTTP](#d4)

### D1

Move ownership of layout, geometry, styles, reply validation, types, core notation and SVG drawing from Hub to @finos/calm-diagram/lens. Retire the private renderer. One implementation serves both hosts. Keep Hub working unchanged.

### D2

No dependency from the shared renderer back to a host. Accept theme and overlay contributions as inputs. Keep routing, extension calls and decorator behaviour in Hub. Hosts own toolbars, keys and messages. React is a peer for shared components.

### D3

A renderer-only fix must enter the builds and releases of both Hub and VS Code. Check workflow paths and both products’ release selection.

### D4

Preserve both HTTP services. Keep extension.json and notation.json as the sources of truth for both hosts, with no manifest format change. Validate bundled notation. Use the existing diagram-lens reply, never code supplied by an extension at runtime.

## Example

{
  "control": "parity",
  "given": {
    "document": "A single unsaved service called Orders",
    "hub": "offline for Canvas"
  },
  "expect": {
    "views": [
      "unchanged Hub"
    ],
    "changedFile": false,
    "documentSent": false
  }
}
