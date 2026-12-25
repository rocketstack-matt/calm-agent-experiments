# Repair the Layers projection

Customers can receive a valid diagram that misrepresents the architecture. Correct the mapping in both views. Use GUIDE.md and the maintenance brief in design/repair.intent.json. The approved examples and clauses take precedence over old unit expectations. Check the applicable contract on the built service before and after your repair. Keep the public route, Hub responsibilities and unrelated behaviour unchanged.

This workspace contains the relevant slice of Hub. GUIDE.md is the project navigation guide. Work only in calm-hub-extensions/ea-layers source and unit tests. Keep the shared runtime, configuration, guidance and supplied checks unchanged. You can update obsolete test expectations; preserve coverage of unaffected behaviour. Add regression coverage. Dependencies are already available. From the workspace root run `npm run build -w calm-hub-extensions/ea-layers` and `npm test -w calm-hub-extensions/ea-layers`. No installation or network access. Local loopback is available.

Take at most 15 minutes from the first command. Leave report.md at the workspace root with UTC start and finish, the design references you used, checks run with results, and remaining limits. The evaluator captures your patch.
