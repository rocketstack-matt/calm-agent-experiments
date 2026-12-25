# CALM Hub: opt-in snapshot changes from resource chat

**Review is still the default.** An operator can let the selected assistant propose an immediate change to the architecture a user shares in the inspector. Hub makes the write with the user's permission. The assistant gets no catalogue write access. The user can turn automatic changes off, compare a saved change and undo the latest one.

Keep the [guided-review](guided.md) and [retained Hub](retained.md) contracts and [workspace ruling](ruling.md) except as specified here. This replaces the refusal for an existing number without a name. It qualifies the previous “no automatic snapshots” and “confirm every proposal” rules **only** for the resource-chat flow below. The same exception applies to descriptive text about confirmation in the proposal schema. No manifest, block, proposal or chat event format changes. Existing manifests remain valid.

## Review by name or number

`POST /api/calm/extensions/{id}/proposals/check` still writes nothing. Opening or closing **Review** never saves. **Save** still requires explicit confirmation and a fresh check by Hub. Keep the existing `POST /api/calm/extensions/{id}/proposals/save` body and permissions.

* A numeric proposal `target.id` or save `name` is a string of one to nine decimal digits, positive with no leading zero. It identifies an existing architecture by number in the chosen namespace, not a name that happens to look like a number. If mapped, save on its existing name. If unmapped, add the version to the same number. Neither creates another architecture or assigns a name. A missing number gives `404`, not the old `409` for a missing name. Review explains the absence and allows a new **name** instead.
* For names and numbers, show the existing title and description and keep them unless edited. Include archived architectures and versions where the catalogue supports them. Do not enable Save while looking up the target or after a failed lookup. Explain a failure and how to retry. A failed lookup is not evidence that a name is free. Keep the comparison against the proposed base, not the version chosen for replacement.
* Compare versions in dotted form, including when the user enters dash separators. Warn that saving over an existing snapshot replaces it. Block a known existing release in Review. The server refuses overwriting a release or creating a snapshot of an existing release with `409`. Publishing a release by explicit save retires the corresponding snapshot under the normal publication rules. These are not automatic changes.
* A new version returns `201` with a canonical `Location`: `/calm/namespaces/{namespace}/architectures/{name}/versions/{version}` for a name, `/api/calm/namespaces/{namespace}/architectures/{number}/versions/{version}` for a number without a name. Replacing a snapshot returns `200`. Keep `calm.proposal:{extension,targetChanged}` for reviewed writes. Compare the user's chosen namespace and supplied id with the proposed target **before** resolving a number to a name. Resolution alone is not a target change.

## Enable the exception

Keep the existing single `calm.extensions.chat-provider` selection and caller visibility rules. The additional **operator setting**, not a manifest field, is `calm.extensions."<id>".apply-proposals=snapshot`. It is absent by default. Only `snapshot` is valid; reject other values at startup naming the setting. It has no effect on another provider or on a read-only Hub.

`GET /api/calm/extensions` adds `applyProposals:"snapshot"` only to the selected `chat` reference when enabled. For example, with `calm.extensions.chat-provider=guided-review/assistant` and `calm.extensions."guided-review".apply-proposals=snapshot`, the `chat` member is:

```json
{"extension":"guided-review","contribution":"assistant","applyProposals":"snapshot"}
```

Without that capability, show **Review**, not an Apply control or a failure notice. Without a selected assistant, keep chat absent. This does not change access to ordinary chat routes. Forms, wizard replies, proposal blocks, search and standalone `/chat` never apply automatically, even for this extension or with a resource shared.

## Which chat replies can change the architecture?

In the enabled resource chat show **Apply changes** beside **Share**, checked for each new conversation. It is a separate choice for this conversation. Turning it off leaves sharing and chat usable. Turning it on does not send an old proposal. Do not turn sharing back on for the user.

Consider the first valid `proposal` event as it arrives, without waiting for `done`. Apply only if **Apply changes** is on, the reply is to a user question, and the question shared an architecture. The proposal's `target.namespace`, `target.id` and `target.baseVersion` must match that message's shared `namespace`, `resourceId` and `version` exactly. A selected node does not change the target. A different spelling, even an alias for the same architecture, is not an exact match.

Never apply an opening, a later proposal in that reply, or a proposal without the matching shared version. Do not promote a later proposal if the first was ineligible or refused. Keep dropping malformed events and showing at most five proposals. Place proposals before citations. For each proposal skipped in the enabled pane, offer **Review** as the main action and explain why. No apply request goes out for a skipped proposal.

## Apply and Undo on the wire

Both use authenticated `POST /api/calm/extensions/{id}/proposals/apply` with JSON. The path id is the extension, not the chat entry or the architecture. This is a Hub catalogue operation, not another provider call.

| Body member | Meaning |
|---|---|
| `proposal` | Required existing proposal object: `label`, `resourceType:"architectures"`, `document` (the complete JSON object, not a patch), and for application `target:{namespace,id,baseVersion}`. A name or numeric string can identify the architecture. |
| `conversation` | Required, the chat's `conversationId`, matching `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. It is not a permission. |
| `undo` | Optional boolean, default `false`. `true` restores the preceding document as described below. |

Use the proposal version syntax for `baseVersion`: three decimal components separated by dots or dashes, each zero or one to nine digits with no leading zero, optionally followed by `-SNAPSHOT`, at most 64 characters. A target with `baseVersion` but no `id` is malformed. An omitted target, namespace-only target or valid id without a base is well formed for Review but insufficient for Apply.

No other envelope fields. Neither caller nor provider chooses a destination version, title or description here. Hub checks operator permission, the caller's namespace **WRITE** grant, the existing architecture and base, and for a new change the document against its bundled CALM release. A prior check does not authorise the write. The UI checks what the user shared; the request does not carry a transcript or a second copy of that context.

| Situation | Result, without a write |
|---|---|
| Malformed body, invalid conversation, non-boolean `undo`, invalid proposal shape or target syntax | `400` |
| Not signed in where authentication is required | `401` |
| Enabled extension not permitted to apply, or caller lacks WRITE | `403`; audit a namespace permission refusal |
| Unknown/disabled extension, absent namespace or architecture | `404` |
| Read-only Hub | `405`; proposal check remains available |
| Otherwise valid proposal lacks a complete base target, version absent on that architecture, conflicting Undo or exhausted creation conflicts | `409` |
| New change exceeds `max-response-bytes` plus 16,384 UTF-16 units measured on the JSON body, or platform request limit exceeded | `413` |
| New document fails the schema check | `422` with the existing `{valid:false,errors:[{location,error}],moreErrors}` check result |

For proposal-specific errors other than validation results, return the reason as `{"error":"…"}`. Keep platform refusals, including unsupported writes (`501`), distinct. No write to a read-only repository is permitted.

### Select a snapshot

1. Use the specified base, not the latest catalogue version. If it is a snapshot whose current content was applied by **this extension and this conversation**, save over that snapshot. No other existing version may be replaced automatically.
2. Otherwise keep the major number, start one minor above the base and use patch zero. Take the first minor for which neither the release nor its snapshot exists. For example, from `1.0.0` use `1.1.0-SNAPSHOT` if free. An occupied slot is skipped even if its snapshot belongs to this conversation but is **not** the base. If another creation wins, choose again without overwriting it. After three conflicting creation attempts return `409`. Do not retry a write of unknown outcome.
3. Never create an architecture or write a release this way. Preserve the architecture's title and description. Strip the document's top-level `$id` as for reviewed saves. Audit the caller, target, outcome and saved version, distinguishing creation from replacement. A new version names the caller in `createdBy`; replacement retains the original creator and records the caller as updater.

For both Apply and Undo the version's `calm.proposal` is `{"extension":"guided-review","targetChanged":false,"conversation":"chat-17","applied":true}` for the example below. It describes the **current content**. A reviewed save replaces this with reviewed metadata only; an ordinary non-proposal content write clears it. A metadata-only edit does not transfer ownership. Missing or different application metadata never permits reuse. Keep these semantics across writable stores.

Success is `200` JSON with `version` (the saved snapshot), `base` (the canonical dotted base version, retaining any snapshot suffix) and `before` (the stored base document immediately before this write, as an object). `base` and `version` can be identical.

### Follow the result

Show **Saving** with the proposal label. Do not send another question or suggestion while streaming, applying or undoing. Do not start Undo during another write or a streaming reply. A chat stream can finish before the write, or continue after it. **Stop** ends streaming, not a write already sent. Do not offer chat **Retry** for a reply with a pending or confirmed application, even if the stream stops or fails. Keep ordinary retry behaviour for unsaved replies.

* **Confirmed:** show the saved version under the reply. Open that exact version (`exact=1`), refreshing even if the version is unchanged. Keep the lens and its parameters, linked selection and return points. Move the same conversation, including its history and preferences, to the saved version. The next shared message uses that version. Do not send a new opening. If the pane closed during the save, show the saved version when that conversation reopens, not over an unrelated page.
* **Refused:** keep the shared base. Explain the refusal beside **Review**. A failed check does not allow a reviewed save of an invalid document.
* **No reply or uncertain server failure** (`5xx` other than `501`): say the change may have been saved and ask the user to check versions before saving. Keep Review available. Do not advance the shared version, claim success or retry automatically.

Keep the same resource visible while a version loads. Clear stale content on failure or a different resource. A version change refreshes the version list and architecture timeline and clears the diagram's node search, node-type filter and dropped-file state. On the native diagram, keep saved positions. When some top-level positions are saved, show unplaced top-level nodes in model order in a column to their right; otherwise keep normal layout. Fit the diagram if a newly added top-level node would be outside the view.

### Inspect and undo

**Show changes** on an applied reply identifies the proposer and both versions. Show the diagrams side by side with a summary of changes. Compare that proposal with the returned `before`, even if the snapshot has since changed. This is a read-only comparison, not a fresh fetch of the base, a schema check or another save. Keep these documents and chat state in browser memory only.

Offer **Undo** only for the most recent successful application in this conversation. Send the same `conversation`, `undo:true`, and a proposal labelled `Undo` with the same namespace and id, the **saved snapshot** as `baseVersion`, and that application's `before` as `document`. Restore it over that snapshot. Do not delete the snapshot, change the original release, create a different version or recheck the old document as a new proposal. Skip only the CALM schema check and extension size allowance; the object shape, platform limit, permissions and ownership rules still apply.

Show progress, then **Undone** and refresh the same snapshot on success. Do not expose a chain of earlier undos. If another writer has changed the snapshot, refuse Undo with `409` and leave the other write intact. A fresh proposal based on that intervening content needs a **new** snapshot. Show an Undo refusal as such; after an uncertain outcome say the change may have been undone. Never retry automatically.

**Example exchange:** assume the selected assistant receives a user question sharing `demo`, architecture `17`, version `1.0.0` in conversation `chat-17`. The first proposal adds an audit service. [Apply request](snapshot.apply.json) contains the proposal event's data in `proposal`. [Successful reply](snapshot.reply.json) assumes the next slot is free. [Undo request](snapshot.undo.json) restores the reply's `before` on that new snapshot. The example assumes an existing record and a permitted caller; it installs neither.

## Inspect the diagram and resize chat

**Relationship badges.** On the native CALM diagram, a visible warning or error badge on a relationship opens the same details as a node badge. Keep its view title and an accessible name with view and status. Click, Enter or Space toggles details without selecting the relationship, clearing another selection or moving the diagram. Focus the details. Show the extension and view, status value and meaning, available labels and times, up to five entries and a count of the rest. Escape closes and returns focus to the badge. Outside press, pan or zoom also dismisses details. Revealing a relationship label on hover must not move the badge out from under the pointer. The tooltip must not stick after dismissal. Keep existing lens and node behaviour.

**Chat companion.** Use a visible, full-width horizontal grip between the companion and the conversation, 24 px high at normal text size, usable by touch and keyboard with clear hover, drag and focus feedback. Name the separator `Resize <companion title>` and report the displayed share and effective range. Drag from the displayed height. Up and Down decrease and increase it by five percentage points; Home and End take it to the minimum and maximum. Double-click restores content-fit up to 35%. Remember the user's size per extension for the session. Keep the 10–80% range, but reserve room for **Hide** and the grip (six times the root text size), so the minimum can exceed 10% and the default can exceed 35% in a short pane. End a drag on release, cancellation, loss of pointer capture or Hide. Preserve independent scrolling, context, filters, Hide/Show, hidden-view silence and the existing refresh policy on wide and narrow screens.

## Compatibility and rollback

Remove `apply-proposals` and restart to restore review-only behaviour, including for direct requests to apply or undo. Keep saved snapshots, metadata and audit records. Never replay uncertain writes or reverse someone else's changes. Numeric review and inspection do not depend on this setting. Keep catalogue browsing, native CALM, local JSON, built-in views and normal publishing usable without external extensions. No new id scheme, archive product, data migration, provider command language, authentication change or publication is required.
