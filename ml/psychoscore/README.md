# PSYCHOSCORE ML Training

Custom psychometric-to-MIDI model for MPN Conductor.

## Quick Start (Auto-Detect)

The start script automatically detects your hardware (Mac M4/CPU vs NVIDIA GPU) and launches the appropriate Docker container:

```bash
./scripts/start.sh
```

## Setup

### 1. Prerequisites

- **Docker Desktop** (running)
- **Python 3.11+**
- **Hardware:**
  - **Mac:** Apple Silicon (M1/M2/M3/M4) with 16GB+ RAM (48GB+ recommended for training)
  - **PC:** NVIDIA GPU (RTX 3090/4090/5070) with 16GB+ VRAM

### 2. Manual Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
# For Mac M4 / CPU:
pip install -r requirements-mac.txt

# For NVIDIA GPU:
pip install -r requirements.txt
```

## Directory Structure

```
ml/psychoscore/
├── tokenizer/           # REMI + psychometric tokenizer
├── data/               # Data processing scripts
├── train/              # Training scripts
├── inference/          # Inference server
└── checkpoints/        # Model checkpoints (gitignored)
```

## Training

### Option A: Mac M4 Pro (MPS / Full Precision)

Optimized for Apple Silicon using Metal Performance Shaders (MPS) and full precision (float32) since bitsandbytes (QLoRA) is not CUDA-only.

```bash
# Step 1: Generate Stratified Data (46k pairs)
python data/generate_synthetic_pairs.py --num_pairs 50000 --stratified --output ./data/synthetic

# Step 2: Run Training Pipeline
# Note: --num-synthetic 0 because we generated data manually above
python scripts/run_training_pipeline.py --config train/config_mac.yaml --num-synthetic 0 --skip-download
```

### Option B: RTX 5070 Ti (CUDA / QLoRA)

Optimized for NVIDIA GPUs using 4-bit Quantization (QLoRA) to fit in 16GB VRAM.

```bash
# Step 1: Run Training Pipeline
python scripts/run_training_pipeline.py --config train/config.yaml --num-synthetic 50000
```

## Inference Server

The inference server provides an HTTP API for generating MIDI from psychometric profiles.

- **URL:** `http://localhost:8001`
- **Docs:** `http://localhost:8001/docs`

### Multi-Track Orchestral Generation

The server automatically generates appropriate instrumentation based on the profile:

- **Trauma Level:** Controls dissonance and instrument selection (e.g., High → Brass/Tremolo Strings)
- **RSI Dominant:**
  - *Real:* Low strings/winds (Cello, Bassoon)
  - *Symbolic:* Keyboards/Strings (Piano, Violin)
  - *Imaginary:* Ethereal (Flute, Celesta)
- **Entropy:** Controls randomness and additional "color" instruments

## Citation

```bibtex
@misc{psychoscore2026,
  title={PSYCHOSCORE: Psychometric-Conditioned Symbolic Music Generation},
  author={MPN Team},
  year={2026}
}
```
