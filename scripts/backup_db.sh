#!/bin/bash
# SupplySphere Automated Database Backup & Verification Script
# Assessment 14: Manufacturing Deployment

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/supplysphere}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/supplysphere_backup_${TIMESTAMP}.sql.gz"
DB_NAME="${POSTGRES_DB:-supplysphere_db}"
DB_USER="${POSTGRES_USER:-supplysphere_user}"

echo "[INFO] Starting SupplySphere database backup at $(date)..."
mkdir -p "${BACKUP_DIR}"

# 1. Execute pg_dump with compression
pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists | gzip > "${BACKUP_FILE}"

echo "[SUCCESS] Backup written to ${BACKUP_FILE} ($(du -h "${BACKUP_FILE}" | cut -f1))"

# 2. Verify archive integrity
gzip -t "${BACKUP_FILE}"
echo "[VERIFIED] Backup file integrity validated successfully."

# 3. Retain only last 14 daily backups
find "${BACKUP_DIR}" -name "supplysphere_backup_*.sql.gz" -mtime +14 -delete
echo "[CLEANUP] Pruned backups older than 14 days."
