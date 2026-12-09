FROM aibeego-api:local-checklist-item-assign-20261127
COPY api-business-goals /tmp/business-goals-release/api-business-goals
COPY generated-client /tmp/business-goals-release/generated-client
COPY business-goal-planner.js source-manifest.json patch-api.cjs /tmp/business-goals-release/
RUN node /tmp/business-goals-release/patch-api.cjs
