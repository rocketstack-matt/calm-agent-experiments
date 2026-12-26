# Workspace handover

Study decision: show the warning by dispatch and keep the existing limits on concurrent calls.

For the search-to-chat journey, name the recipient and warn about charges and retention no later than dispatch. A notice while typing also qualifies. A notice first shown after dispatch does not. Keep assistant selection as a UI rule. All existing permissions still apply.

Search and chat share the extension’s general call limit until provider response headers arrive. An established chat stream uses the separate chat stream pool and no longer occupies a general call slot. While that general limit is full, refuse either type of additional call with 503 and Retry-After: 1 without contacting the provider. Keep the per-user limits, independent stream pools, timeouts and release rules in retained.md.
