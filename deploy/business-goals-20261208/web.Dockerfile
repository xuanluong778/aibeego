FROM aibeego-web:local-pricing-redesign-20261201
USER root
COPY page.cjs goals.css source-manifest.json patch-web.cjs /tmp/business-goals-release/
RUN node /tmp/business-goals-release/patch-web.cjs
USER nextjs
