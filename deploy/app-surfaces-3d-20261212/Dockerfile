FROM aibeego-web:local-overview-3d-20261212
USER root
COPY surfaces.css source-manifest.json patch.cjs /tmp/app-surfaces-3d/
RUN node /tmp/app-surfaces-3d/patch.cjs
USER nextjs
