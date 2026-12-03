FROM aibeego-web:local-my-work-width-links-20261130
USER root
COPY patch.cjs /tmp/opinion-ai-color-patch.cjs
RUN node /tmp/opinion-ai-color-patch.cjs
USER nextjs
