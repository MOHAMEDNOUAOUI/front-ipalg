# Une seule image pour la VM (docker/podman) et OpenShift.
# Build :  docker build -f dockerfile -t ipalg-front .
# VM    :  docker run --env-file env.list -p 8080:8080 ipalg-front
# OCP   :  variables via ConfigMap (envFrom), voir deploy/openshift/values.front.yaml

# ---------- 1. Build Angular ----------
FROM docker.io/library/node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

# ---------- 2. Runtime rootless ----------
# nginx-unprivileged : utilisateur non root, compatible avec l'UID aleatoire d'OpenShift.
FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
USER root
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist/ipalg/browser /usr/share/nginx/html
COPY docker/entry.sh /entry.sh
# OpenShift lance le conteneur avec un UID aleatoire du groupe 0 : droits de groupe = droits du proprietaire.
RUN tr -d '\r' < /entry.sh > /entry.tmp && mv /entry.tmp /entry.sh \
 && mkdir -p /tmp/runtime \
 && chgrp -R 0 /entry.sh /tmp/runtime /usr/share/nginx/html \
 && chmod -R g=u /tmp/runtime /usr/share/nginx/html \
 && chmod g+rx /entry.sh
USER 101
EXPOSE 8080
ENTRYPOINT ["/entry.sh"]
CMD ["nginx", "-g", "daemon off;"]
