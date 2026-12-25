FROM node:24-alpine AS relay
COPY server /srv
CMD ["node", "/srv/main.ts"]

FROM node:24-alpine AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Bound test concurrency on small builders.
RUN npm test -- --maxWorkers=3
RUN npm run build

FROM nginx:stable-alpine AS game
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=web /src/dist /srv
