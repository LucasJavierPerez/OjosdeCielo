# Landing pública de la clínica. Se construye desde la raíz del repo:
#   docker build -f apps/web/Dockerfile .
#
# En Railway: Root Directory = / y Dockerfile Path = apps/web/Dockerfile.

FROM node:24-alpine AS build
WORKDIR /repo

# Las VITE_* se hornean en el bundle durante el build; no son variables de
# runtime. VITE_URL_APP es la dirección de la app de tutores (a donde apuntan el
# QR y los botones de instalar/ingresar); si falta se usa la de producción por
# defecto de src/config/clinica.ts. VITE_URL_PANEL es opcional: si está, el pie
# muestra un acceso discreto para el equipo. Railway pasa las variables del
# servicio como build args, así que alcanza con definirlas en el panel.
ARG VITE_URL_APP
ARG VITE_URL_PANEL
ENV VITE_URL_APP=$VITE_URL_APP \
    VITE_URL_PANEL=$VITE_URL_PANEL

RUN corepack enable

# Primero los manifiestos: si no cambian, Docker reutiliza la capa de install.
# Tienen que estar los de todo el workspace para que --frozen-lockfile cierre.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/
COPY apps/cliente/package.json apps/cliente/
COPY apps/admin/package.json apps/admin/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile

# Railway a veces reutiliza esta capa aunque el código haya cambiado; referenciar
# el SHA del commit antes del COPY obliga a rehacer el resto desde acá.
ARG RAILWAY_GIT_COMMIT_SHA
RUN echo "commit ${RAILWAY_GIT_COMMIT_SHA}" > /tmp/build-commit

COPY . .
RUN pnpm --filter @ojosdecielo/web build

# ---------------------------------------------------------------------------
# Servido
#
# Caddy y no un servidor de Node: son archivos estáticos. Usa el mismo
# Caddyfile (y por lo tanto el mismo CSP) que las otras dos apps.
# ---------------------------------------------------------------------------
FROM caddy:2-alpine
COPY --from=build /repo/apps/web/dist /srv
COPY infra/Caddyfile /etc/caddy/Caddyfile
