#!/bin/bash
echo "=== Stopping Collectibles Vault ==="

cd "$(dirname "$0")/../docker"
docker-compose down

echo ""
echo "Services stopped. Data is preserved."
echo "To start again: ./scripts/start.sh"
