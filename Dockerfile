# ---- UI build (Node is used only here; the runtime image stays Python-only) ----
FROM node:22-alpine AS web
WORKDIR /build/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY web ./
COPY app/countries.py /build/app/countries.py
RUN npm run build

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /srv
COPY requirements.txt .
RUN pip install -r requirements.txt

FROM base AS test
COPY requirements-dev.txt pytest.ini ./
RUN pip install -r requirements-dev.txt
COPY app ./app
COPY tests ./tests
RUN python -m pytest -q -p no:cacheprovider

FROM base AS runtime
COPY app ./app
RUN rm -rf ./app/static
COPY --from=web /build/app/static ./app/static
# Must match the owner of gluetun.env on the host (change here and in docker-compose.yml).
USER 1000:1000
ENV VS_PORT=3142
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import os,urllib.request;urllib.request.urlopen(f'http://{os.environ.get(\"VS_HOST\") or \"127.0.0.1\"}:{os.environ.get(\"VS_PORT\",\"3142\")}/healthz',timeout=4)"
CMD ["sh", "-c", "exec uvicorn --factory app.main:create_app --host ${VS_HOST:-127.0.0.1} --port ${VS_PORT} --no-proxy-headers --no-server-header --log-level info"]
