# Repair Layers projection

Maintain the indexed Hub architecture in isolated-hub-replay. Modify ea-layers. Preserve proxy-to-ea-layers. No additions or prerequisites. Baseline: e2a0aaa4009850878a6d305becd4357f89434a3ab8f89ecd7a5bc56278beabb1.

Use layers-meaning/v1 in layers.spec.json (c95f975ab371978b95fda7efb7ae7aeb6f9cec7a9db534c7562b8b32fa5bf69f). Clauses: #/clauses/serving, #/clauses/access, #/clauses/structure, #/clauses/identity.

Verify this example:

{
  "control": "layers-meaning",
  "given": {
    "view": "layered",
    "document": {
      "$schema": "https://calm.finos.org/release/1.4/meta/calm.json",
      "nodes": [
        {
          "unique-id": "quote",
          "node-type": "service",
          "name": "Quote engine",
          "description": "quote"
        },
        {
          "unique-id": "rates",
          "node-type": "service",
          "name": "Rates API",
          "description": "rates"
        }
      ],
      "relationships": [
        {
          "unique-id": "lookup",
          "relationship-type": {
            "connects": {
              "source": {
                "node": "quote"
              },
              "destination": {
                "node": "rates"
              }
            }
          }
        }
      ]
    }
  },
  "expect": {
    "edges": [
      {
        "type": "Serving",
        "source": "rates",
        "target": "quote",
        "relationship": "lookup"
      }
    ]
  }
}
