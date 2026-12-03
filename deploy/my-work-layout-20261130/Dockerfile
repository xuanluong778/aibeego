FROM aibeego-web:local-members-avatars-topbar-20261127
USER root
COPY patch.cjs /tmp/my-work-layout-patch.cjs
RUN node /tmp/my-work-layout-patch.cjs
USER nextjs
