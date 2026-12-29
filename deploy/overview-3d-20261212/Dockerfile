FROM aibeego-web:local-autopilot-tabs-20261208
USER root
COPY page.cjs page.css source-manifest.json patch.cjs /tmp/overview-3d-release/
RUN node /tmp/overview-3d-release/patch.cjs
USER nextjs
