# Psychoscore v2 - Mac/Apple Silicon (MPS)
# 
# Uses ACE-Step for music generation (replaces audiocraft/stable-audio-tools)
# ACE-Step: Commercial-grade quality, <8GB VRAM, full MPS support
#
# Key: Use BF16=false on macOS to avoid precision errors
# Auto-downloads models to ~/.cache/ace-step/checkpoints

FROM python:3.10-bookworm

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    git \
    ffmpeg \
    fluidsynth \
    libsndfile1 \
    curl \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip
RUN pip install --upgrade pip

# Install PyTorch (MPS support comes automatically on ARM64)
RUN pip install --no-cache-dir \
    torch \
    torchvision \
    torchaudio

# Install spacy separately with compatible version first
RUN pip install --no-cache-dir "spacy>=3.7.0,<4.0.0"

# Install ACE-Step from GitHub (MPS-compatible music generation)
# Use --no-deps to avoid strict dependency conflicts, then install deps manually
RUN pip install --no-cache-dir --no-deps \
    git+https://github.com/ace-step/ACE-Step.git

# Install ACE-Step's core dependencies with flexible versions
RUN pip install --no-cache-dir \
    transformers>=4.40.0 \
    diffusers>=0.27.0 \
    accelerate \
    safetensors \
    einops \
    tqdm \
    gradio \
    soundfile \
    librosa \
    py3langid \
    hangul-romanize \
    num2words \
    g2p-en \
    pypinyin

# Install API dependencies
RUN pip install --no-cache-dir \
    fastapi>=0.100.0 \
    uvicorn>=0.23.0 \
    python-multipart \
    pydantic>=2.0.0

# Copy source
COPY . .

# Environment defaults for Mac
ENV CHECKPOINT_PATH=/app/checkpoints
ENV OUTPUT_DIR=/app/output
ENV DEVICE=mps
ENV BF16=false
ENV PYTHONUNBUFFERED=1

# Expose API port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Run Psychoscore API (uses ACE-Step internally)
CMD ["python", "-m", "uvicorn", "psychoscore_api:app", "--host", "0.0.0.0", "--port", "8000"]
