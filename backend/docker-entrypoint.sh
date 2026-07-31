#!/bin/sh
# The container owns its schema: it replays the migration chain against whatever database
# DATABASE_URL points at, then starts the API. `migrate deploy` is idempotent, so restarting
# the container is safe. The keyword catalogue is seeded by System.Start() inside the app.
set -e

echo "🟢 applying database migrations"
# The local binary, not `npx`: npx would silently fetch Prisma from the registry if it were
# missing, turning a packaging mistake into a network dependency on every container start.
./node_modules/.bin/prisma migrate deploy

echo "🟢 starting the API"
exec node dist/app.js
