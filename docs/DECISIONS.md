# Design decisions

These are conventions observed in the code, not a reconstruction of the original conversation. Record new decisions here when their rationale matters for future changes.

| Current choice | Consequence |
| --- | --- |
| Cookie sessions backed by PostgreSQL | Browser requests need credentials and a matching allowed origin. Check secure-cookie settings when changing hosting. |
| Recipes belong to a user | Check ownership in the API, not just in the UI. A recipe ID alone is insufficient. |
| Create and update use the same [input schema](../packages/shared/src/recipes/schema.ts) | PUT expects a complete recipe. A partial edit needs a deliberate contract change. |
| Ordered ingredient and instruction rows | Preserve positions when saving and test the order after reload. |
| Separate development and production [Compose configurations](DEPLOYMENT.md) | Local development runs Node processes on the host. Containerized production uses the database service name instead of localhost. |
