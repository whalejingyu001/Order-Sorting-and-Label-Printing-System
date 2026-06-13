#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB_DIR="/Users/bh/.codex-data/wms-order-picking-system"
DB_PATH="$DB_DIR/dev.db"

cd "$ROOT_DIR"

echo "Installing dependencies..."
npm install

echo "Generating Prisma Client..."
./node_modules/.bin/prisma generate --schema ./prisma/schema.prisma

echo "Preparing local SQLite database..."
mkdir -p "$DB_DIR"
rm -f "$DB_PATH"
sqlite3 "$DB_PATH" < prisma/init.sql

echo "Preparing sample data..."
mkdir -p sample-data
node scripts/generate-sample-data.mjs

echo ""
echo "Local setup completed."
echo "Database: $DB_PATH"
echo "Sample data: $ROOT_DIR/sample-data"
