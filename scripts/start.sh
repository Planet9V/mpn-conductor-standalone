#!/bin/bash
# =============================================================================
# MPN Conductor - Auto-Detect and Start Script
# Automatically selects GPU (CUDA) or Mac/CPU inference based on hardware
# =============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  MPN Conductor - Auto-Detection       ${NC}"
echo -e "${BLUE}========================================${NC}"

# Detect hardware
detect_hardware() {
    # Check for NVIDIA GPU
    if command -v nvidia-smi &> /dev/null; then
        if nvidia-smi &> /dev/null; then
            GPU_NAME=$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null | head -1)
            GPU_MEMORY=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader 2>/dev/null | head -1)
            echo -e "${GREEN}✓ NVIDIA GPU detected: ${GPU_NAME} (${GPU_MEMORY})${NC}"
            echo "cuda"
            return
        fi
    fi
    
    # Check for Apple Silicon
    if [[ "$(uname -s)" == "Darwin" ]]; then
        if [[ "$(uname -m)" == "arm64" ]]; then
            CHIP=$(sysctl -n machdep.cpu.brand_string 2>/dev/null || echo "Apple Silicon")
            MEM=$(sysctl -n hw.memsize 2>/dev/null | awk '{printf "%.0fGB", $1/1024/1024/1024}')
            echo -e "${GREEN}✓ Apple Silicon detected: ${CHIP} (${MEM} RAM)${NC}"
            echo "mps"
            return
        else
            echo -e "${YELLOW}⚠ Intel Mac detected - using CPU mode${NC}"
            echo "cpu"
            return
        fi
    fi
    
    # Default to CPU
    echo -e "${YELLOW}⚠ No GPU detected - using CPU mode${NC}"
    echo "cpu"
}

# Get the detected hardware type
HARDWARE=$(detect_hardware)

echo ""
echo -e "${BLUE}Hardware mode: ${GREEN}${HARDWARE}${NC}"
echo ""

# Set environment variables based on hardware
case $HARDWARE in
    cuda)
        export PSYCHOSCORE_DOCKERFILE="Dockerfile"
        export PSYCHOSCORE_DEVICE="cuda"
        export COMPOSE_PROFILES="gpu"
        echo -e "${GREEN}→ Using GPU-optimized PSYCHOSCORE (QLoRA, fp16)${NC}"
        ;;
    mps|cpu)
        export PSYCHOSCORE_DOCKERFILE="Dockerfile.mac"
        export PSYCHOSCORE_DEVICE="cpu"
        export COMPOSE_PROFILES="mac"
        echo -e "${GREEN}→ Using Mac/CPU PSYCHOSCORE (full precision)${NC}"
        ;;
esac

# Check if we should just detect or actually start
if [[ "$1" == "--detect-only" ]]; then
    echo ""
    echo -e "${BLUE}Detection complete. To start:${NC}"
    echo "  ./scripts/start.sh"
    exit 0
fi

# Check for required environment variables
if [[ ! -f ".env" && ! -f ".env.local" ]]; then
    echo -e "${YELLOW}⚠ No .env file found. Creating from template...${NC}"
    if [[ -f ".env.example" ]]; then
        cp .env.example .env
    fi
fi

# Build and start containers
echo ""
echo -e "${BLUE}Starting MPN Conductor...${NC}"
echo ""

# Use the appropriate docker-compose command
if [[ "$HARDWARE" == "cuda" ]]; then
    docker compose up -d --build
else
    # For Mac, use the modified compose that uses Dockerfile.mac
    docker compose up -d --build
fi

# Wait for services to be ready
echo ""
echo -e "${BLUE}Waiting for services...${NC}"
sleep 5

# Health check
echo ""
echo -e "${BLUE}Health checks:${NC}"

# Check PostgreSQL
if docker compose exec -T mpn-postgres pg_isready -U mpn_user -d mpn_conductor &> /dev/null; then
    echo -e "  ${GREEN}✓ PostgreSQL${NC}"
else
    echo -e "  ${RED}✗ PostgreSQL${NC}"
fi

# Check PSYCHOSCORE
if curl -s http://localhost:8001/health &> /dev/null; then
    PSYCH_STATUS=$(curl -s http://localhost:8001/health | python3 -c "import sys,json; d=json.load(sys.stdin); print('model' if d.get('model_loaded') else 'fallback')" 2>/dev/null || echo "unknown")
    echo -e "  ${GREEN}✓ PSYCHOSCORE (${PSYCH_STATUS} mode)${NC}"
else
    echo -e "  ${RED}✗ PSYCHOSCORE${NC}"
fi

# Check main app
if curl -s http://localhost:3001 &> /dev/null; then
    echo -e "  ${GREEN}✓ MPN Conductor App${NC}"
else
    echo -e "  ${YELLOW}⏳ MPN Conductor App (still starting...)${NC}"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  MPN Conductor is running!            ${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "  App:         ${BLUE}http://localhost:3001${NC}"
echo -e "  PSYCHOSCORE: ${BLUE}http://localhost:8001/health${NC}"
echo -e "  PostgreSQL:  ${BLUE}localhost:5433${NC}"
echo ""
echo -e "  Hardware:    ${GREEN}${HARDWARE}${NC}"
echo ""
