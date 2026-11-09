FROM node:20-bullseye AS build

WORKDIR /app

ARG VITE_BASE_API=/api
ARG VITE_PROXY_TARGET=http://mall-admin:8080
ENV VITE_BASE_API=${VITE_BASE_API}
ENV VITE_PROXY_TARGET=${VITE_PROXY_TARGET}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY deployment/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
RUN chmod -R a+rX /usr/share/nginx/html

EXPOSE 80
