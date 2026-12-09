FROM aibeego-web:local-goals-dark-20261208
USER root
COPY unified-dark.css source-manifest.json patch.cjs /tmp/unified-dark-release/
RUN node /tmp/unified-dark-release/patch.cjs
USER nextjs
