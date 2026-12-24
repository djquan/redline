FROM node:24-alpine AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# The box is slow and busy with other things, so fewer tests run at once and each may take longer.
RUN npm test -- --maxWorkers=3 --testTimeout=120000
RUN npm run build

FROM node:24-alpine AS relay
COPY server /srv
CMD ["node", "/srv/main.ts"]

FROM nginx:stable-alpine AS game
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=web /src/dist /srv
