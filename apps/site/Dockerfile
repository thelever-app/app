# Built from the repository root: docker build -f apps/site/Dockerfile .
# The image of the public web: the service site, which answers from the bucket, and the job
# generate-site, which writes it from the database. Node runs the TypeScript sources by stripping
# types, so the image keeps the workspace layout, as the image of the room server does (ADR 0003).
# packages/db brings packages/game, packages/dilemmas, packages/identity and packages/consent,
# whose types and tables it uses, and packages/avatar, the avatar the first two share and link in
# their node_modules, and packages/research with packages/events, the contract of the dataset; the illustrations of La Palanca come from the web of the app, at the same
# path next to apps/site; packages/ui draws the faces of the players the home shows.

FROM node:24.21.0-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20 AS install
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/site/package.json apps/site/
COPY packages/avatar/package.json packages/avatar/
COPY packages/game/package.json packages/game/
COPY packages/dilemmas/package.json packages/dilemmas/
COPY packages/identity/package.json packages/identity/
COPY packages/consent/package.json packages/consent/
COPY packages/moderation/package.json packages/moderation/
COPY packages/analytics/package.json packages/analytics/
COPY packages/feedback/package.json packages/feedback/
COPY packages/events/package.json packages/events/
COPY packages/research/package.json packages/research/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --prod --frozen-lockfile --ignore-scripts --filter '@thelever-app/site...'

FROM node:24.21.0-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20
WORKDIR /app
ENV NODE_ENV=production
COPY --from=install /app/node_modules node_modules
COPY --from=install /app/apps/site/node_modules apps/site/node_modules
COPY --from=install /app/packages/db/node_modules packages/db/node_modules
COPY --from=install /app/packages/ui/node_modules packages/ui/node_modules
COPY --from=install /app/packages/game/node_modules packages/game/node_modules
COPY --from=install /app/packages/dilemmas/node_modules packages/dilemmas/node_modules
COPY --from=install /app/packages/events/node_modules packages/events/node_modules
COPY --from=install /app/packages/research/node_modules packages/research/node_modules
COPY apps/site/package.json apps/site/
COPY apps/site/src apps/site/src
COPY apps/site/assets apps/site/assets
COPY apps/web/src/assets/brand apps/web/src/assets/brand
COPY packages/avatar/package.json packages/avatar/
COPY packages/game/package.json packages/game/
COPY packages/avatar/src packages/avatar/src
COPY packages/game/src packages/game/src
COPY packages/dilemmas/package.json packages/dilemmas/
COPY packages/dilemmas/src packages/dilemmas/src
COPY packages/identity/package.json packages/identity/
COPY packages/identity/src packages/identity/src
COPY packages/consent/package.json packages/consent/
COPY packages/consent/src packages/consent/src
COPY packages/moderation/package.json packages/moderation/
COPY packages/analytics/package.json packages/analytics/
COPY packages/feedback/package.json packages/feedback/
COPY packages/moderation/src packages/moderation/src
COPY packages/analytics/src packages/analytics/src
COPY packages/feedback/src packages/feedback/src
COPY packages/events/package.json packages/events/
COPY packages/events/src packages/events/src
COPY packages/research/package.json packages/research/
COPY packages/research/src packages/research/src
COPY packages/db/package.json packages/db/
COPY packages/db/src packages/db/src
COPY packages/ui/package.json packages/ui/
COPY packages/ui/src packages/ui/src
USER node
CMD ["node", "apps/site/src/server.ts"]
