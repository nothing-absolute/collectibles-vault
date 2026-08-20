# Collectibles Vault

AI-powered collectibles inventory management system.

## Quick Start

### Prerequisites
- RunPod account with $15 credit
- GitHub account
- SSH key pair

### Setup (on RunPod GPU instance)

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/collectibles-vault.git
cd collectibles-vault

# 2. Run setup
./scripts/setup_server.sh

# 3. Start services
./scripts/start.sh
```

### Access
- Frontend: http://YOUR_IP:3000
- Backend API: http://YOUR_IP:8000
- API Docs: http://YOUR_IP:8000/docs

## Features
- 📸 Photo upload with AI recognition (LLaVA 1.6)
- 💰 Automatic price estimation from eBay
- 📊 Inventory management by category
- 📦 Lot builder with smart grouping
- 🎯 Bulk image processing

## Tech Stack
- **Backend:** Python FastAPI + PostgreSQL
- **Frontend:** React + Tailwind CSS
- **AI:** LLaVA 1.6 7B (image recognition)
- **Infrastructure:** Docker + NVIDIA GPU

## Commands

```bash
# Start services
./scripts/start.sh

# Stop services (saves GPU costs)
./scripts/stop.sh

# View logs
docker-compose -f docker/docker-compose.yml logs -f
```

## Environment Variables

Copy `.env.example` to `.env` and set:
- `EBAY_APP_ID` - eBay developer API key (optional, free)

## Project Structure

```
collectibles-vault/
├── backend/          # FastAPI application
├── frontend/         # React application
├── docker/           # Docker configuration
├── scripts/          # Setup and management scripts
└── data/             # Uploaded images
```
