#!/usr/bin/env bash
# ==============================================================================
# Script: deploy-production.sh
# Muc dich: Tu dong hoa quy trinh deploy code moi tu GitHub len VPS Production
# He thong production: https://marketingautoaz.com
# DEV aibeego.com uses its separate dev workflow; supply verified production paths.
# Repo production: git@github.com:xuanluong778/aibeego.git (branch main)
# ==============================================================================

set -euo pipefail

# ------------------------------------------------------------------------------
# 1. CAU HINH CO BAN (CONFIGURATION)
# ------------------------------------------------------------------------------
REPO_DIR="${REPO_DIR:-}"
MIRROR_DIR="${MIRROR_DIR:-}"
DOCKER_DIR="${DOCKER_DIR:-}"
GIT_REMOTE_URL="${GIT_REMOTE_URL:-git@github.com:xuanluong778/aibeego.git}"
GIT_REMOTE_NAME="${GIT_REMOTE_NAME:-origin}"
GIT_BRANCH="${GIT_BRANCH:-main}"

COMPOSE_PROJECT="${COMPOSE_PROJECT:-marketingaz}"
COMPOSE_FILE_BASE="${COMPOSE_FILE_BASE:-${DOCKER_DIR}/docker-compose.yml}"
COMPOSE_FILE_VPS="${COMPOSE_FILE_VPS:-${DOCKER_DIR}/docker-compose.vps.yml}"
COMPOSE_FILE_LIMITS="${COMPOSE_FILE_LIMITS:-${DOCKER_DIR}/docker-compose.limits.yml}"
COMPOSE_FILE_RELEASE="${COMPOSE_FILE_RELEASE:-${DOCKER_DIR}/docker-compose.release.yml}"
ENV_FILE="${ENV_FILE:-${DOCKER_DIR}/.env}"
BACKUP_DIR="${BACKUP_DIR:-${DOCKER_DIR}/backups}"

POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-marketingspa-postgres}"
REDIS_CONTAINER="${REDIS_CONTAINER:-marketingspa-redis}"
NGINX_CONTAINER="${NGINX_CONTAINER:-marketingspa-nginx}"
API_CONTAINER="${API_CONTAINER:-marketingspa-api}"
WEB_CONTAINER="${WEB_CONTAINER:-marketingspa-web}"

INTERNAL_HEALTH_URL="${INTERNAL_HEALTH_URL:-http://127.0.0.1:3999/api/v1/health}"
INTERNAL_READY_URL="${INTERNAL_READY_URL:-http://127.0.0.1:3999/api/v1/ready}"
INTERNAL_WEB_URL="${INTERNAL_WEB_URL:-http://127.0.0.1:3999/login}"
PUBLIC_DOMAIN_URL="${PUBLIC_DOMAIN_URL:-https://marketingautoaz.com}"
DEPLOY_ENV="${DEPLOY_ENV:-production}"

DEPLOY_WORKER="${DEPLOY_WORKER:-0}"
FORCE_DEPLOY="${FORCE_DEPLOY:-0}"
RUN_MIGRATION="${RUN_MIGRATION:-0}"
ALLOW_LOW_DISK="${ALLOW_LOW_DISK:-0}"
MIN_FREE_DISK_KB="${MIN_FREE_DISK_KB:-2097152}"
TARGET_COMMIT="${TARGET_COMMIT:-}"
IMAGE_SOURCE="${IMAGE_SOURCE:-local}"
PREBUILT_API_IMAGE="${PREBUILT_API_IMAGE:-}"
PREBUILT_WEB_IMAGE="${PREBUILT_WEB_IMAGE:-}"
PREBUILT_WORKER_IMAGE="${PREBUILT_WORKER_IMAGE:-}"
GHCR_REGISTRY="${GHCR_REGISTRY:-ghcr.io}"
GHCR_USER="${GHCR_USER:-}"
GHCR_TOKEN="${GHCR_TOKEN:-}"

# Validate the logical deployment target before tools, git, Docker, backup or traps.
# --check-environment is read-only and does not prove the VPS/data are isolated.
if [[ "${DEPLOY_ENV}" != production || "${PUBLIC_DOMAIN_URL}" != https://marketingautoaz.com ]]; then
  printf '%s\n' 'Production target must be marketingautoaz.com; use the DEV workflow for aibeego.com.' >&2
  exit 64
fi
for target_path in "${REPO_DIR}" "${DOCKER_DIR}"; do
  if [[ ! "${target_path}" =~ ^/[a-zA-Z0-9._/-]+$ || "/${target_path}/" == */../* || "${target_path}" == *REPLACE* ]]; then
    printf '%s\n' 'Set explicit verified production REPO_DIR and DOCKER_DIR; no DEV path fallback is allowed.' >&2
    exit 64
  fi
done
if [[ "${1:-}" == --check-environment ]]; then
  printf '%s\n' '{"environment":"production","app_url":"https://marketingautoaz.com","check_only":true}'
  exit 0
elif [[ -n "${1:-}" ]]; then
  printf '%s\n' 'Unknown argument' >&2
  exit 64
fi

if [[ -n "${PREBUILT_API_IMAGE}" || -n "${PREBUILT_WEB_IMAGE}" ]]; then
  IMAGE_SOURCE="ghcr"
fi

TIMESTAMP="$(date +'%Y%m%d_%H%M%S')"
PREV_COMMIT=""
NEW_COMMIT=""
CURRENT_BACKUP_FILE=""
RELEASE_OVERRIDE_BACKUP=""
HAD_RELEASE_OVERRIDE=0
RELEASE_OVERRIDE_UPDATED=0
GIT_UPDATED=0
MIRROR_UPDATED=0
CONTAINERS_UPDATED=0
CURL_CONNECT_TIMEOUT="${CURL_CONNECT_TIMEOUT:-5}"
CURL_MAX_TIME="${CURL_MAX_TIME:-15}"
SKIP_PUBLIC_DOMAIN_CHECK="${SKIP_PUBLIC_DOMAIN_CHECK:-0}"
SERVICES_TO_UP="api web"
if [[ "${DEPLOY_WORKER}" == "1" ]]; then
  SERVICES_TO_UP="api web worker"
fi

# Mau sac hien thi terminal
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# ------------------------------------------------------------------------------
# 2. HAM TIEN ICH (LOGGING & HELPERS)
# ------------------------------------------------------------------------------
log_info()    { echo -e "${BLUE}[INFO]${NC} $(date +'%H:%M:%S') - $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $(date +'%H:%M:%S') - $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $(date +'%H:%M:%S') - $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $(date +'%H:%M:%S') - $1" >&2; }

cmd_exists() {
  command -v "$1" >/dev/null 2>&1
}

read_env_var() {
  local key="$1"
  local default_val="${2:-}"
  local raw=""
  if [[ -f "${ENV_FILE}" ]]; then
    raw=$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 | cut -d'=' -f2- | tr -d '\r' || true)
    raw="${raw#\"}"
    raw="${raw%\"}"
    raw="${raw#\'}"
    raw="${raw%\'}"
  fi
  if [[ -n "${raw}" ]]; then
    printf '%s' "${raw}"
  else
    printf '%s' "${default_val}"
  fi
}

url_encode() {
  local value="$1"
  if cmd_exists python3; then
    python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""), end="")' "${value}"
  else
    printf '%s' "${value}"
  fi
}

# Ham thuc thi docker compose chuan Production (Tuyet doi khong dung docker-compose.local.yml)
run_compose() {
  local args=(
    -p "${COMPOSE_PROJECT}"
    --env-file "${ENV_FILE}"
    -f "${COMPOSE_FILE_BASE}"
    -f "${COMPOSE_FILE_VPS}"
  )
  if [[ -f "${COMPOSE_FILE_LIMITS}" ]]; then
    args+=(-f "${COMPOSE_FILE_LIMITS}")
  fi
  if [[ -f "${COMPOSE_FILE_RELEASE}" ]]; then
    args+=(-f "${COMPOSE_FILE_RELEASE}")
  fi
  docker compose "${args[@]}" "$@"
}

# ------------------------------------------------------------------------------
# 3. HAM ROLLBACK KHI CO SU CO (AUTOMATED ROLLBACK)
# ------------------------------------------------------------------------------
rollback() {
  local exit_code=$?
  if [[ $exit_code -ne 0 ]]; then
    echo ""
    log_error "=========================================================="
    log_error "TIEN TRINH DEPLOY GAP SU CO! BAT DAU QUY TRINH XU LY LOI"
    log_error "=========================================================="

    if [[ "${GIT_UPDATED}" -eq 1 && -n "${PREV_COMMIT}" && -d "${REPO_DIR}" ]]; then
      log_warn "1. Rollback ma nguon git ve commit cu: ${PREV_COMMIT}"
      git -C "${REPO_DIR}" checkout -B "${GIT_BRANCH}" "${PREV_COMMIT}" || git -C "${REPO_DIR}" checkout -f "${PREV_COMMIT}" || true
      if [[ "${MIRROR_UPDATED}" -eq 1 && -n "${MIRROR_DIR}" && "${MIRROR_DIR}" != "${REPO_DIR}" && -d "${MIRROR_DIR}" ]]; then
        rsync -a --exclude '.git' --exclude 'node_modules' --exclude '.next' --exclude 'tmp' --exclude '.env*' --exclude 'backups' --exclude 'uploads' "${REPO_DIR}/" "${MIRROR_DIR}/" || true
      fi
    fi

    if [[ "${RELEASE_OVERRIDE_UPDATED}" -eq 1 ]]; then
      if [[ "${HAD_RELEASE_OVERRIDE}" -eq 1 && -n "${RELEASE_OVERRIDE_BACKUP}" && -f "${RELEASE_OVERRIDE_BACKUP}" ]]; then
        log_warn "2. Khoi phuc cau hinh release cu: ${COMPOSE_FILE_RELEASE}"
        cp -f "${RELEASE_OVERRIDE_BACKUP}" "${COMPOSE_FILE_RELEASE}" || true
      elif [[ "${HAD_RELEASE_OVERRIDE}" -eq 0 && -f "${COMPOSE_FILE_RELEASE}" ]]; then
        log_warn "2. Xoa file release moi tao trong lan deploy nay: ${COMPOSE_FILE_RELEASE}"
        rm -f "${COMPOSE_FILE_RELEASE}" || true
      fi
    fi

    if [[ "${CONTAINERS_UPDATED}" -eq 1 ]]; then
      log_warn "3. Khoi phuc cac container truoc do (${SERVICES_TO_UP})..."
      cd "${DOCKER_DIR}"
      run_compose up -d --no-deps --no-build ${SERVICES_TO_UP} || true
      if docker ps --format '{{.Names}}' | grep -Fx "${NGINX_CONTAINER}" >/dev/null; then
        docker exec "${NGINX_CONTAINER}" nginx -s reload || true
      fi
    fi

    if [[ -n "${CURRENT_BACKUP_FILE}" && -f "${CURRENT_BACKUP_FILE}" ]]; then
      log_warn "4. Ban backup database da duoc luu tai:"
      log_warn "   ${CURRENT_BACKUP_FILE}"
      log_warn "   Neu can restore database ve trang thai truoc deploy, chay lenh:"
      log_warn "   docker exec -i ${POSTGRES_CONTAINER} pg_restore -U ${DB_USER:-marketingspa} -d ${DB_NAME:-marketingspa} --clean --if-exists < '${CURRENT_BACKUP_FILE}'"
    fi

    echo ""
    log_error "Deploy that bai. Kiem tra log chi tiet:"
    log_error "- API Log:    docker logs ${API_CONTAINER} --tail 50"
    log_error "- Web Log:    docker logs ${WEB_CONTAINER} --tail 50"
    log_error "- Nginx Log:  docker logs ${NGINX_CONTAINER} --tail 50"
    log_error "=========================================================="
  fi
  if [[ -n "${RELEASE_OVERRIDE_BACKUP}" && -f "${RELEASE_OVERRIDE_BACKUP}" ]]; then
    rm -f "${RELEASE_OVERRIDE_BACKUP}" || true
  fi
  if [[ "${GHCR_LOGGED_IN:-0}" -eq 1 ]]; then
    docker logout "${GHCR_REGISTRY}" >/dev/null 2>&1 || true
  fi
  exit $exit_code
}
trap rollback EXIT

# ------------------------------------------------------------------------------
# 4. BUOC 1: KIEM TRA TIEN DIEU KIEN (PRE-FLIGHT CHECKS)
# ------------------------------------------------------------------------------
echo -e "${CYAN}================================================================${NC}"
echo -e "${CYAN}   QUY TRINH DEPLOY PRODUCTION (marketingautoaz.com)          ${NC}"
echo -e "${CYAN}================================================================${NC}"
log_info "Kiem tra cac cong cu va file cau hinh can thiet..."

for tool in git docker curl; do
  if ! cmd_exists "$tool"; then
    log_error "Thieu cong cu: $tool tren he thong. Vui long cai dat truoc."
    exit 1
  fi
done

if [[ -n "${MIRROR_DIR}" ]] && ! cmd_exists rsync; then
  log_error "Thieu cong cu rsync khi MIRROR_DIR duoc cau hinh."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  log_error "Docker Compose V2 chua duoc cai dat."
  exit 1
fi

if [[ ! -d "${REPO_DIR}/.git" ]]; then
  log_error "Thu muc git REPO_DIR khong ton tai hoac khong phai git repo: ${REPO_DIR}"
  exit 1
fi

if [[ ! -f "${COMPOSE_FILE_BASE}" || ! -f "${COMPOSE_FILE_VPS}" ]]; then
  log_error "Thieu file Docker Compose Production tai ${DOCKER_DIR}"
  exit 1
fi

if [[ ! -f "${ENV_FILE}" ]]; then
  log_error "Khong tim thay file ${ENV_FILE}. Khong the deploy vi thieu bien moi truong."
  exit 1
fi

if [[ "${IMAGE_SOURCE}" == "ghcr" ]]; then
  if [[ -z "${PREBUILT_API_IMAGE}" || -z "${PREBUILT_WEB_IMAGE}" ]]; then
    log_error "IMAGE_SOURCE=ghcr yeu cau ca PREBUILT_API_IMAGE va PREBUILT_WEB_IMAGE."
    exit 1
  fi
  if [[ "${DEPLOY_WORKER}" == "1" && -z "${PREBUILT_WORKER_IMAGE}" ]]; then
    log_error "DEPLOY_WORKER=1 voi IMAGE_SOURCE=ghcr yeu cau PREBUILT_WORKER_IMAGE."
    exit 1
  fi
fi

FREE_DISK_KB=$(df -Pk "${DOCKER_DIR}" | awk 'NR==2 {print $4}')
if [[ -n "${FREE_DISK_KB}" ]]; then
  if [[ "${FREE_DISK_KB}" -lt "${MIN_FREE_DISK_KB}" && "${ALLOW_LOW_DISK}" != "1" ]]; then
    log_error "Dung luong o dia trong qua thap (${FREE_DISK_KB} KB < ${MIN_FREE_DISK_KB} KB). Don dep Docker/disk hoac dat ALLOW_LOW_DISK=1."
    exit 1
  elif [[ "${FREE_DISK_KB}" -lt 5242880 ]]; then
    log_warn "Canh bao: o dia con trong duoi 5 GB (${FREE_DISK_KB} KB). Can theo doi khi build Docker image."
  fi
fi

DB_USER=$(read_env_var "POSTGRES_USER" "marketingspa")
DB_PASS=$(read_env_var "POSTGRES_PASSWORD" "")
DB_NAME=$(read_env_var "POSTGRES_DB" "marketingspa")

log_success "Cau hinh Docker Production hop le."
log_info "Bao ve file .env: Khong ghi de file ${ENV_FILE}"

if [[ -f "${COMPOSE_FILE_RELEASE}" ]]; then
  HAD_RELEASE_OVERRIDE=1
  RELEASE_OVERRIDE_BACKUP="$(mktemp)"
  cp -f "${COMPOSE_FILE_RELEASE}" "${RELEASE_OVERRIDE_BACKUP}"
fi

# ------------------------------------------------------------------------------
# 5. BUOC 2: BACKUP DATABASE TRUOC KHI CAP NHAT (DB BACKUP)
# ------------------------------------------------------------------------------
log_info "--- BUOC 1: BACKUP DATABASE TRUOC CAP NHAT ---"
mkdir -p "${BACKUP_DIR}"

if ! docker exec "${POSTGRES_CONTAINER}" pg_isready -U "${DB_USER}" >/dev/null 2>&1; then
  log_error "Container PostgreSQL (${POSTGRES_CONTAINER}) khong phan hoi."
  exit 1
fi

CURRENT_BACKUP_FILE="${BACKUP_DIR}/marketingspa_backup_${TIMESTAMP}.dump"
log_info "Dang tao ban dump tai: ${CURRENT_BACKUP_FILE} ..."

docker exec "${POSTGRES_CONTAINER}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" -F c -b > "${CURRENT_BACKUP_FILE}"

BACKUP_SIZE=$(stat -c%s "${CURRENT_BACKUP_FILE}" 2>/dev/null || stat -f%z "${CURRENT_BACKUP_FILE}" 2>/dev/null || echo 0)
if [[ "${BACKUP_SIZE}" -lt 100000 ]]; then
  log_error "File backup qua nho (${BACKUP_SIZE} bytes), co the qua trinh backup gap loi. Dung deploy."
  exit 1
fi
log_success "Backup database thanh cong (${BACKUP_SIZE} bytes): ${CURRENT_BACKUP_FILE}"

# ------------------------------------------------------------------------------
# 6. BUOC 3: CAP NHAT CODE MOI NHAT TU GITHUB
# ------------------------------------------------------------------------------
log_info "--- BUOC 2: PULL CODE MOI TU GITHUB (${GIT_REMOTE_URL} -> ${GIT_BRANCH}) ---"
cd "${REPO_DIR}"

PREV_COMMIT=$(git rev-parse HEAD)
log_info "Commit hien tai: ${PREV_COMMIT}"

if ! git remote | grep -Fx "${GIT_REMOTE_NAME}" >/dev/null; then
  log_info "Them remote ${GIT_REMOTE_NAME}: ${GIT_REMOTE_URL}"
  git remote add "${GIT_REMOTE_NAME}" "${GIT_REMOTE_URL}"
else
  CURRENT_REMOTE_URL=$(git remote get-url "${GIT_REMOTE_NAME}" || true)
  if [[ "${CURRENT_REMOTE_URL}" != "${GIT_REMOTE_URL}" ]]; then
    log_info "Cap nhat URL remote ${GIT_REMOTE_NAME} -> ${GIT_REMOTE_URL}"
    git remote set-url "${GIT_REMOTE_NAME}" "${GIT_REMOTE_URL}"
  fi
fi

if [[ -n "${TARGET_COMMIT}" ]]; then
  log_info "Fetching commit/ref muc tieu ${TARGET_COMMIT} tu ${GIT_REMOTE_NAME}..."
  git fetch "${GIT_REMOTE_NAME}" "${GIT_BRANCH}"
  git fetch "${GIT_REMOTE_NAME}" "${TARGET_COMMIT}" >/dev/null 2>&1 || true
  REMOTE_COMMIT=$(git rev-parse "${TARGET_COMMIT}")
else
  log_info "Fetching commit moi tu ${GIT_REMOTE_NAME}/${GIT_BRANCH}..."
  git fetch "${GIT_REMOTE_NAME}" "${GIT_BRANCH}"
  REMOTE_COMMIT=$(git rev-parse "${GIT_REMOTE_NAME}/${GIT_BRANCH}")
fi
log_info "Commit muc tieu: ${REMOTE_COMMIT}"

CURRENT_API_IMAGE=$(docker inspect -f '{{.Config.Image}}' "${API_CONTAINER}" 2>/dev/null || true)
CURRENT_WEB_IMAGE=$(docker inspect -f '{{.Config.Image}}' "${WEB_CONTAINER}" 2>/dev/null || true)
IMAGE_UNCHANGED=1
if [[ "${IMAGE_SOURCE}" == "ghcr" && ( "${CURRENT_API_IMAGE}" != "${PREBUILT_API_IMAGE}" || "${CURRENT_WEB_IMAGE}" != "${PREBUILT_WEB_IMAGE}" ) ]]; then
  IMAGE_UNCHANGED=0
fi

if [[ "${PREV_COMMIT}" == "${REMOTE_COMMIT}" && "${IMAGE_UNCHANGED}" -eq 1 && "${FORCE_DEPLOY}" != "1" && "${RUN_MIGRATION}" != "1" ]]; then
  log_success "He thong da o commit moi nhat (${REMOTE_COMMIT}). Bo qua build/pull va restart."
  log_info "De ep buoc deploy lai, chay: FORCE_DEPLOY=1 ./deploy-production.sh"
  trap - EXIT
  if [[ -n "${RELEASE_OVERRIDE_BACKUP}" && -f "${RELEASE_OVERRIDE_BACKUP}" ]]; then
    rm -f "${RELEASE_OVERRIDE_BACKUP}" || true
  fi
  exit 0
fi

if [[ "${PREV_COMMIT}" != "${REMOTE_COMMIT}" ]]; then
  log_info "Chuyen sang branch ${GIT_BRANCH} va cap nhat code den ${REMOTE_COMMIT}..."
  if [[ -n "${TARGET_COMMIT}" ]]; then
    git checkout -B "${GIT_BRANCH}" "${REMOTE_COMMIT}"
    git reset --hard "${REMOTE_COMMIT}"
  else
    git checkout -B "${GIT_BRANCH}" "${GIT_REMOTE_NAME}/${GIT_BRANCH}"
    git reset --hard "${GIT_REMOTE_NAME}/${GIT_BRANCH}"
  fi
  GIT_UPDATED=1
fi
NEW_COMMIT=$(git rev-parse HEAD)
SHORT_SHA=$(git rev-parse --short HEAD)
log_success "Da san sang ma nguon tai commit: ${NEW_COMMIT}"

# Dong bo sang thu muc mirror (chi khi duoc cau hinh ro va khac REPO_DIR)
if [[ -n "${MIRROR_DIR}" && "${MIRROR_DIR}" != "${REPO_DIR}" && -d "${MIRROR_DIR}" ]]; then
  log_info "Dong bo code sang thu muc mirror: ${MIRROR_DIR}..."
  MIRROR_UPDATED=1
  rsync -a --delete \
    --exclude '.git' \
    --exclude 'node_modules' \
    --exclude '.next' \
    --exclude 'tmp' \
    --exclude '.env' \
    --exclude '.env.*' \
    --exclude 'backups' \
    --exclude 'uploads' \
    "${REPO_DIR}/" "${MIRROR_DIR}/" || log_warn "Dong bo mirror co canh bao, tiep tuc tien trinh deploy."
fi

# ------------------------------------------------------------------------------
# 7. BUOC 4: CHUAN BI DOCKER IMAGES (PULL GHCR HOAC BUILD TU REPO_DIR)
# ------------------------------------------------------------------------------
RELEASE_TAG="gh-${SHORT_SHA}-${TIMESTAMP}"
GHCR_LOGGED_IN=0

if [[ "${IMAGE_SOURCE}" == "ghcr" ]]; then
  log_info "--- BUOC 3: TAI DOCKER IMAGES TU REGISTRY (${GHCR_REGISTRY}) ---"
  API_IMAGE="${PREBUILT_API_IMAGE}"
  WEB_IMAGE="${PREBUILT_WEB_IMAGE}"
  WORKER_IMAGE="${PREBUILT_WORKER_IMAGE}"

  if [[ -n "${GHCR_TOKEN}" && -n "${GHCR_USER}" ]]; then
    log_info "Dang dang nhap ${GHCR_REGISTRY} voi user ${GHCR_USER}..."
    printf '%s' "${GHCR_TOKEN}" | docker login "${GHCR_REGISTRY}" -u "${GHCR_USER}" --password-stdin >/dev/null
    GHCR_LOGGED_IN=1
  fi

  log_info "Dang pull API image: ${API_IMAGE}..."
  docker pull "${API_IMAGE}"

  log_info "Dang pull Web image: ${WEB_IMAGE}..."
  docker pull "${WEB_IMAGE}"

  if [[ "${DEPLOY_WORKER}" == "1" ]]; then
    log_info "Dang pull Worker image: ${WORKER_IMAGE}..."
    docker pull "${WORKER_IMAGE}"
  fi

  if [[ "${GHCR_LOGGED_IN}" -eq 1 ]]; then
    docker logout "${GHCR_REGISTRY}" >/dev/null 2>&1 || true
    GHCR_LOGGED_IN=0
  fi

  log_success "Tai Docker images tu registry hoan tat."
else
  log_info "--- BUOC 3: BUILD DOCKER IMAGES CHO PRODUCTION TU ${REPO_DIR} ---"

  API_IMAGE="marketingaz-api:${RELEASE_TAG}"
  WEB_IMAGE="marketingaz-web:${RELEASE_TAG}"
  WORKER_IMAGE="marketingaz-worker:${RELEASE_TAG}"

  if [[ "${PUBLIC_DOMAIN_URL}" == https://* ]]; then
    DEFAULT_WS_URL="wss://${PUBLIC_DOMAIN_URL#https://}"
  else
    DEFAULT_WS_URL="ws://${PUBLIC_DOMAIN_URL#http://}"
  fi
  BUILD_APP_URL=$(read_env_var "NEXT_PUBLIC_APP_URL" "${PUBLIC_DOMAIN_URL}")
  BUILD_API_URL=$(read_env_var "NEXT_PUBLIC_API_URL" "${PUBLIC_DOMAIN_URL}")
  BUILD_WS_URL=$(read_env_var "NEXT_PUBLIC_WS_URL" "${DEFAULT_WS_URL}")
  BUILD_GOOGLE_CLIENT_ID=$(read_env_var "NEXT_PUBLIC_GOOGLE_CLIENT_ID" "")

  if [[ "${BUILD_APP_URL}" == *"localhost"* || "${BUILD_API_URL}" == *"localhost"* ]]; then
    log_warn "NEXT_PUBLIC_* trong ${ENV_FILE} dang tro localhost; ep dung ${PUBLIC_DOMAIN_URL} khi build web."
    BUILD_APP_URL="${PUBLIC_DOMAIN_URL}"
    BUILD_API_URL="${PUBLIC_DOMAIN_URL}"
    BUILD_WS_URL="${DEFAULT_WS_URL}"
  fi

  log_info "Dang build API image: ${API_IMAGE}..."
  docker build -f "${REPO_DIR}/apps/api/Dockerfile" -t "${API_IMAGE}" "${REPO_DIR}"

  log_info "Dang build Web image: ${WEB_IMAGE} (APP_URL=${BUILD_APP_URL})..."
  docker build \
    -f "${REPO_DIR}/apps/web/Dockerfile" \
    --build-arg "NEXT_PUBLIC_APP_URL=${BUILD_APP_URL}" \
    --build-arg "NEXT_PUBLIC_API_URL=${BUILD_API_URL}" \
    --build-arg "NEXT_PUBLIC_WS_URL=${BUILD_WS_URL}" \
    --build-arg "NEXT_PUBLIC_GOOGLE_CLIENT_ID=${BUILD_GOOGLE_CLIENT_ID}" \
    --build-arg "API_INTERNAL_URL=http://api:4000" \
    --build-arg "LP_RELEASE_BUILD=1" \
    -t "${WEB_IMAGE}" \
    "${REPO_DIR}"

  if [[ "${DEPLOY_WORKER}" == "1" ]]; then
    log_info "Dang build Worker image: ${WORKER_IMAGE}..."
    docker build -f "${REPO_DIR}/apps/worker/Dockerfile" -t "${WORKER_IMAGE}" "${REPO_DIR}"
  fi

  log_success "Build Docker images hoan tat."
fi

# ------------------------------------------------------------------------------
# 8. BUOC 5: PRISMA MIGRATION (NEU CO THAY DOI SCHEMA)
# ------------------------------------------------------------------------------
log_info "--- BUOC 4: KIEM TRA VA CHAY PRISMA MIGRATIONS ---"
MIGRATION_CHANGED=0
if [[ -n "${PREV_COMMIT}" && -n "${NEW_COMMIT}" && "${PREV_COMMIT}" != "${NEW_COMMIT}" ]]; then
  if [[ -n "$(git -C "${REPO_DIR}" diff --name-only "${PREV_COMMIT}" "${NEW_COMMIT}" -- packages/database/prisma)" ]]; then
    MIGRATION_CHANGED=1
  fi
fi

if [[ "${MIGRATION_CHANGED}" -eq 1 || "${RUN_MIGRATION}" == "1" ]]; then
  log_info "Phat hien thay doi trong schema Prisma. Tien hanh chay migrations..."

  if [[ -z "${DB_PASS}" ]]; then
    log_error "Khong doc duoc POSTGRES_PASSWORD tu ${ENV_FILE} de chay migration."
    exit 1
  fi

  POSTGRES_NETWORK=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "${POSTGRES_CONTAINER}" | awk '{print $1}')
  if [[ -z "${POSTGRES_NETWORK}" ]]; then
    POSTGRES_NETWORK="${COMPOSE_PROJECT}_default"
  fi
  ENCODED_DB_PASS=$(url_encode "${DB_PASS}")
  MIGRATE_DB_URL="postgresql://${DB_USER}:${ENCODED_DB_PASS}@postgres:5432/${DB_NAME}?schema=public"

  docker run --rm \
    --network "${POSTGRES_NETWORK}" \
    -v "${REPO_DIR}:/app" \
    -w /app \
    -e "DATABASE_URL=${MIGRATE_DB_URL}" \
    node:20-alpine \
    sh -c 'if [ -x /app/node_modules/.bin/prisma ]; then /app/node_modules/.bin/prisma migrate deploy --schema=packages/database/prisma/schema.prisma; else npx --yes prisma@6.1.0 migrate deploy --schema=packages/database/prisma/schema.prisma; fi'

  log_success "Prisma migrations hoan tat."
else
  log_info "Khong co thay doi Prisma migration. Bo qua buoc migrate."
fi

# ------------------------------------------------------------------------------
# 9. BUOC 6: CAP NHAT RELEASE OVERRIDE & RESTART DICH VU
# ------------------------------------------------------------------------------
log_info "--- BUOC 5: RESTART CAC APPLICATION SERVICES (${SERVICES_TO_UP}) ---"
cd "${DOCKER_DIR}"

RELEASE_OVERRIDE_UPDATED=1
{
  echo "# Auto-generated by deploy-production.sh (${RELEASE_TAG})"
  echo "services:"
  echo "  api:"
  echo "    image: ${API_IMAGE}"
  echo "  web:"
  echo "    image: ${WEB_IMAGE}"
  if [[ "${DEPLOY_WORKER}" == "1" ]]; then
    echo "  worker:"
    echo "    image: ${WORKER_IMAGE}"
  fi
} > "${COMPOSE_FILE_RELEASE}"

CONTAINERS_UPDATED=1
run_compose up -d --no-deps --no-build ${SERVICES_TO_UP}

if docker ps --format '{{.Names}}' | grep -Fx "${NGINX_CONTAINER}" >/dev/null; then
  log_info "Reload Nginx container de lam moi upstream DNS..."
  docker exec "${NGINX_CONTAINER}" nginx -t
  docker exec "${NGINX_CONTAINER}" nginx -s reload
fi

log_success "Cac container da duoc khoi dong."

# ------------------------------------------------------------------------------
# 10. BUOC 7: KIEM TRA HE THONG SAU DEPLOY (HEALTH & READINESS CHECKS)
# ------------------------------------------------------------------------------
log_info "--- BUOC 6: KIEM TRA HE THONG SAU KHI DEPLOY ---"

# 10.1 Kiem tra Database
log_info "1. Kiem tra PostgreSQL container..."
if docker exec "${POSTGRES_CONTAINER}" pg_isready -U "${DB_USER}" >/dev/null 2>&1; then
  log_success "PostgreSQL dang hoat dong tot."
else
  log_error "PostgreSQL khong phan hoi!"
  exit 1
fi

# 10.2 Kiem tra Redis
log_info "2. Kiem tra Redis container..."
if docker exec "${REDIS_CONTAINER}" redis-cli ping | grep -q "PONG"; then
  log_success "Redis dang hoat dong tot (PONG)."
else
  log_warn "Redis khong phan hoi PONG."
fi

# 10.3 Kiem tra API Health + Ready qua Nginx noi bo
log_info "3. Kiem tra API Health & Ready tai ${INTERNAL_HEALTH_URL}..."
API_OK=0
for i in $(seq 1 30); do
  if curl -fsS --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" "${INTERNAL_HEALTH_URL}" >/dev/null 2>&1 && \
     curl -fsS --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" "${INTERNAL_READY_URL}" >/dev/null 2>&1; then
    API_OK=1
    break
  fi
  echo -n "."
  sleep 2
done
echo ""

if [[ "${API_OK}" -eq 1 ]]; then
  HEALTH_RESP=$(curl -fsS --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" "${INTERNAL_READY_URL}")
  log_success "API Ready OK: ${HEALTH_RESP}"
else
  log_error "API khong san sang tai ${INTERNAL_READY_URL} sau 60 giay."
  log_error "Kiem tra log: docker logs ${API_CONTAINER} --tail 50"
  exit 1
fi

# 10.4 Kiem tra Web SSR noi bo
log_info "4. Kiem tra Web SSR tai ${INTERNAL_WEB_URL}..."
WEB_OK=0
WEB_CODE="000"
for i in $(seq 1 15); do
  WEB_CODE=$(curl -s --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" -o /dev/null -w "%{http_code}" "${INTERNAL_WEB_URL}" || true)
  WEB_CODE="${WEB_CODE:-000}"
  if [[ "${WEB_CODE}" == "200" ]]; then
    WEB_OK=1
    break
  fi
  sleep 2
done
if [[ "${WEB_OK}" -eq 1 ]]; then
  log_success "Web SSR /login tra ve HTTP 200."
else
  log_error "Web SSR /login tra ve HTTP ${WEB_CODE}!"
  log_error "Kiem tra log: docker logs ${WEB_CONTAINER} --tail 50"
  exit 1
fi

# 10.5 Kiem tra Production Domain (bat buoc dat)
if [[ "${SKIP_PUBLIC_DOMAIN_CHECK}" == "1" ]]; then
  log_warn "5. Bo qua kiem tra domain cong khai (SKIP_PUBLIC_DOMAIN_CHECK=1)."
else
  log_info "5. Kiem tra domain chinh ${PUBLIC_DOMAIN_URL}..."
  DOMAIN_OK=0
  DOMAIN_HTTP_CODE="000"
  PUBLIC_HEALTH_CODE="000"
  PUBLIC_HEALTH_URL="${PUBLIC_DOMAIN_URL%/}/api/v1/health"
  for i in $(seq 1 5); do
    DOMAIN_HTTP_CODE=$(curl -s --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" -o /dev/null -w "%{http_code}" -I "${PUBLIC_DOMAIN_URL}" || true)
    DOMAIN_HTTP_CODE="${DOMAIN_HTTP_CODE:-000}"
    PUBLIC_HEALTH_CODE=$(curl -s --connect-timeout "${CURL_CONNECT_TIMEOUT}" --max-time "${CURL_MAX_TIME}" -o /dev/null -w "%{http_code}" "${PUBLIC_HEALTH_URL}" || true)
    PUBLIC_HEALTH_CODE="${PUBLIC_HEALTH_CODE:-000}"
    if [[ "${DOMAIN_HTTP_CODE}" =~ ^(200|301|302|307|308)$ && "${PUBLIC_HEALTH_CODE}" == "200" ]]; then
      DOMAIN_OK=1
      break
    fi
    sleep 2
  done
  if [[ "${DOMAIN_OK}" -eq 1 ]]; then
    log_success "Domain ${PUBLIC_DOMAIN_URL} OK (HTTP ${DOMAIN_HTTP_CODE}, API health HTTP ${PUBLIC_HEALTH_CODE})."
  else
    log_error "Domain ${PUBLIC_DOMAIN_URL} kiem tra that bai (HTTP ${DOMAIN_HTTP_CODE}, API health HTTP ${PUBLIC_HEALTH_CODE})!"
    log_error "Kiem tra Host Nginx, SSL hoac routing proxy truoc khi xac nhan deploy."
    exit 1
  fi
fi

# ------------------------------------------------------------------------------
# 11. HOAN TAT & HIEN THI TRANG THAI
# ------------------------------------------------------------------------------
echo ""
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}       DEPLOY PRODUCTION THANH CONG! (${PUBLIC_DOMAIN_URL})    ${NC}"
echo -e "${GREEN}================================================================${NC}"
echo -e "Commit da deploy:   ${NEW_COMMIT:-$PREV_COMMIT}"
echo -e "Release tag:        ${RELEASE_TAG}"
echo -e "Branch:             ${GIT_BRANCH} (${GIT_REMOTE_URL})"
echo -e "Ban backup DB:      ${CURRENT_BACKUP_FILE}"
echo -e "Trang thai dich vu:"
run_compose ps || true
echo ""

if [[ -n "${RELEASE_OVERRIDE_BACKUP}" && -f "${RELEASE_OVERRIDE_BACKUP}" ]]; then
  rm -f "${RELEASE_OVERRIDE_BACKUP}" || true
fi
trap - EXIT
exit 0
