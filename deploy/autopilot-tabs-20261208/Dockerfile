FROM aibeego-web:local-unified-dark-20261208
USER root
COPY client.js server.js source-manifest.json patch.cjs /tmp/autopilot-tab-layout/
RUN node /tmp/autopilot-tab-layout/patch.cjs
USER nextjs
