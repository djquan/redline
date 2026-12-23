FROM node:24-alpine AS relay
COPY server /srv
CMD ["node", "/srv/main.ts"]

FROM nginx:stable-alpine AS game
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY dist /srv
