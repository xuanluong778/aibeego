FROM aibeego9999-build:20261203-92e05e9
# Match apps/web/package.json without changing the user's installed dependencies.
RUN mkdir /compiler && npm install --prefix /compiler next@15.5.29 --legacy-peer-deps --ignore-scripts --no-audit --no-fund \
    && rm /app/apps/web/node_modules/next \
    && ln -s /compiler/node_modules/next /app/apps/web/node_modules/next \
    && ln -s /app/apps/web/node_modules/react /compiler/node_modules/react \
    && ln -s /app/apps/web/node_modules/react-dom /compiler/node_modules/react-dom
