#!/bin/bash
set -e

echo "=== Collectibles Vault - Server Setup ==="
echo ""

# Update system
echo "Updating system packages..."
apt-get update && apt-get upgrade -y

# Install Docker
echo "Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com | sh
    usermod -aG docker $USER
else
    echo "Docker already installed"
fi

# Install Docker Compose
echo "Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    apt-get install -y docker-compose
else
    echo "Docker Compose already installed"
fi

# Install NVIDIA Container Toolkit (for GPU support)
echo "Installing NVIDIA Container Toolkit..."
if ! command -v nvidia-smi &> /dev/null; then
    distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
    curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
    curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
        sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
        tee /etc/apt/sources.list.d/nvidia-container-toolkit.list
    apt-get update
    apt-get install -y nvidia-container-toolkit
    nvidia-ctk runtime configure --runtime=docker
    systemctl restart docker
else
    echo "NVIDIA toolkit already installed"
fi

# Create project structure
echo "Creating project structure..."
mkdir -p data/images

# Pre-download LLaVA model (optional - saves time on first run)
echo ""
echo "Pre-downloading LLaVA model (this may take a few minutes)..."
python3 -c "
from transformers import AutoProcessor, LlavaForConditionalGeneration
print('Downloading processor...')
AutoProcessor.from_pretrained('llava-hf/llava-1.6-mistral-7b-hf')
print('Downloading model (this is ~4GB)...')
LlavaForConditionalGeneration.from_pretrained('llava-hf/llava-1.6-mistral-7b-hf')
print('Model downloaded successfully!')
" 2>/dev/null || echo "Model download skipped (will download on first run)"

echo ""
echo "=== Setup Complete! ==="
echo ""
echo "Next steps:"
echo "1. Create .env file with your eBay API key (optional):"
echo '   echo "EBAY_APP_ID=your_key_here" > .env'
echo ""
echo "2. Start the services:"
echo "   ./scripts/start.sh"
echo ""
echo "3. Access the app:"
echo "   Frontend: http://$(hostname -I | awk '{print $1}'):3000"
echo "   Backend:  http://$(hostname -I | awk '{print $1}'):8000"
echo "   API Docs: http://$(hostname -I | awk '{print $1}'):8000/docs"
