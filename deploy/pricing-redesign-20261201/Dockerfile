FROM aibeego-web:local-opinion-ai-white-20261130
USER root
COPY patch.cjs overview.cjs pricing.css source-manifest.json /tmp/pricing-redesign/
RUN node /tmp/pricing-redesign/patch.cjs
USER nextjs
