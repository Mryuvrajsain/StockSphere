#!/usr/bin/env bash
set -e

echo "========================================="
echo " Deploying StockSphere on 66.116.246.32"
echo "========================================="

# Install Docker & Docker Compose if not installed
if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
fi

if ! command -v git &> /dev/null; then
    echo "Installing Git..."
    apt-get update && apt-get install -y git
fi

# Clone or pull repo
DEPLOY_DIR="/opt/StockSphere"
if [ -d "$DEPLOY_DIR" ]; then
    echo "Updating existing StockSphere repository..."
    cd "$DEPLOY_DIR"
    git fetch origin
    git reset --hard origin/main
else
    echo "Cloning StockSphere repository..."
    git clone https://github.com/Mryuvrajsain/StockSphere.git "$DEPLOY_DIR"
    cd "$DEPLOY_DIR"
fi

# Launch Docker Compose stack
echo "Building and starting Docker containers..."
docker compose up -d --build --remove-orphans

echo "========================================="
echo " StockSphere deployed successfully!"
echo " Frontend: http://66.116.246.32:3000"
echo " Backend API: http://66.116.246.32:8000/api/v1"
echo " AI Service: http://66.116.246.32:8001"
echo "========================================="
