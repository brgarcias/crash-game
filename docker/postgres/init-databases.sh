#!/bin/bash
set -e

# Create the games and wallets databases if they don't already exist.
# Uses || true so a "database already exists" error is ignored on re-runs.

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB"   -c "CREATE DATABASE games;" 2>/dev/null || true

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB"   -c "CREATE DATABASE wallets;" 2>/dev/null || true

echo "Databases 'games' and 'wallets' ready."
