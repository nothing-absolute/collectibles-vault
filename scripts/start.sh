#!/bin/bash
set -e

echo "=== Starting Collectibles Vault ==="

cd "$(dirname "$0")/.."

# Check for .env file
if [ ! -f .env ]; then
    echo "No .env file found. Creating default..."
    echo "EBAY_APP_ID=" > .env
    echo "Note: Set EBAY_APP_ID in .env for real price data"
fi

# Start services
echo "Starting Docker services..."
cd docker
docker-compose up -d --build

echo ""
echo "=== Services Started ==="
echo ""
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:8000"
echo "API Docs: http://localhost:8000/docs"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop: ./scripts/stop.sh"
