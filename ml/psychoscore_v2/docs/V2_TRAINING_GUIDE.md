# PSYCHOSCORE v2 Training Guide

> **⚠️ CRITICAL: v2 Audio Training Requires CUDA GPU**
>
> The MusicGen-based v2 audio generation pipeline cannot be trained on macOS/MPS.
> This document describes how to complete training on a CUDA-equipped system (e.g., 5070Ti).

---

## Table of Contents

1. [Current Status](#current-status)
2. [Training Requirements](#training-requirements)
3. [Option A: Train on CUDA Machine](#option-a-train-on-cuda-machine)
4. [Option B: Cloud Training](#option-b-cloud-training)
5. [Importing Trained Model](#importing-trained-model)
6. [Standalone Training Repo](#standalone-training-repo)

---

## Current Status

| Component | Status | Reason |
|-----------|--------|--------|
| LoRA_Planner | ✅ Complete | Symbolic only, works on MPS |
| LoRA_Performance | ❌ **INCOMPLETE** | Requires xformers (CUDA only) |
| DPO Alignment | ✅ Complete | Uses symbolic data |
| AudioGen Inference | ⚠️ Partial | Needs trained Performance adapter |

### What's Missing

The **Performance LoRA adapter** (`LoRA_Performance`) trains MusicGen to convert 
musical skeletons into fully realized audio. This requires:

1. **xformers** - Flash attention library (CUDA only)
2. **audiocraft encoder/decoder** - Uses CUDA kernels internally
3. **~8GB VRAM** - For MusicGen-Medium training

---

## Training Requirements

### Hardware Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| GPU | RTX 3080 (10GB) | RTX 4090 / 5070Ti (16GB+) |
| VRAM | 10GB | 16GB |
| RAM | 32GB | 64GB |
| Storage | 100GB | 250GB SSD |

### Software Requirements

```bash
# CUDA 11.8 or 12.x
nvidia-smi  # Verify CUDA is available

# Python 3.10-3.12 (NOT 3.14 - spacy/pydantic issues)
python --version

# PyTorch with CUDA
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

---

## Option A: Train on CUDA Machine

### Step 1: Clone the Training Repository

```bash
# Clone the standalone training repo (or copy from main project)
git clone https://github.com/Planet9V/psychoscore-v2-training.git
cd psychoscore-v2-training
```

### Step 2: Set Up Environment

```bash
# Create environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or: venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements_cuda.txt
```

### Step 3: Download Base Models

```bash
python scripts/download_models.py
# Downloads:
#   - facebook/musicgen-medium
#   - laion/larger_clap_music
```

### Step 4: Prepare Training Data

```bash
# Copy training data from main project
cp -r /path/to/NPM_Music_Conductor_App/ml/psychoscore_v2/data ./data

# Or download fresh
python scripts/prepare_training_data.py
```

### Step 5: Train Performance LoRA

```bash
python train_performance_cuda.py \
    --epochs 3 \
    --batch_size 4 \
    --learning_rate 1e-4 \
    --output_dir checkpoints/lora_performance \
    --device cuda
```

Expected training time: **4-8 hours** on RTX 4090.

### Step 6: Validate Training

```bash
python scripts/validate_training.py --checkpoint checkpoints/lora_performance
```

### Step 7: Export for Deployment

```bash
python scripts/export_model.py \
    --checkpoint checkpoints/lora_performance \
    --output psychoscore_v2_trained.tar.gz
```

---

## Option B: Cloud Training

### Google Colab Pro

```python
# Mount Drive
from google.colab import drive
drive.mount('/content/drive')

# Install dependencies
!pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
!pip install audiocraft peft transformers

# Clone training repo
!git clone https://github.com/Planet9V/psychoscore-v2-training.git
%cd psychoscore-v2-training

# Run training
!python train_performance_cuda.py --epochs 3 --device cuda
```

### RunPod / Lambda Labs

```bash
# SSH into instance
ssh root@<instance-ip>

# Clone and train
git clone https://github.com/Planet9V/psychoscore-v2-training.git
cd psychoscore-v2-training
pip install -r requirements_cuda.txt
python train_performance_cuda.py --epochs 3
```

---

## Importing Trained Model

After training completes, copy the trained adapter back to the main project:

### On CUDA Machine

```bash
# Package the trained model
tar -czvf psychoscore_v2_trained.tar.gz \
    checkpoints/lora_performance/ \
    checkpoints/v2_aligned/
```

### On Mac (Main Project)

```bash
# Copy from CUDA machine
scp user@cuda-machine:~/psychoscore-v2-training/psychoscore_v2_trained.tar.gz .

# Extract to main project
cd /path/to/NPM_Music_Conductor_App/ml/psychoscore_v2
tar -xzvf ~/psychoscore_v2_trained.tar.gz

# Verify
ls checkpoints/lora_performance/
# Should show: adapter_config.json, adapter_model.bin
```

### Update Configuration

```yaml
# config/model_selection.yaml
v2:
  enabled: true
  model_path: "checkpoints/psychoscore_v2/v2_aligned"
  lora_path: "checkpoints/psychoscore_v2/lora_performance"  # ← Add this
```

---

## Standalone Training Repo

A standalone training repository is available for dedicated v2 training:

**Repository:** `https://github.com/Planet9V/psychoscore-v2-training`

### Repository Structure

```
psychoscore-v2-training/
├── README.md                    # This guide
├── requirements_cuda.txt        # CUDA dependencies
├── train_performance_cuda.py    # Main training script
├── scripts/
│   ├── download_models.py       # Model downloader
│   ├── prepare_training_data.py # Data preparation
│   ├── validate_training.py     # Validation
│   └── export_model.py          # Export for deployment
├── config/
│   └── training_config.yaml     # Training hyperparameters
├── data/                        # Training data (gitignored)
│   ├── train_performance.jsonl
│   └── audio/
└── checkpoints/                 # Output (gitignored)
    └── lora_performance/
```

### Key Files to Copy FROM Main Project

Before training, copy these from `NPM_Music_Conductor_App/ml/psychoscore_v2/`:

```
data/train_performance.jsonl
data/train_dpo_symbolic.jsonl
checkpoints/dpo_planner/  (if doing refinement)
```

### Key Files to Copy BACK to Main Project

After training, copy these TO `NPM_Music_Conductor_App/ml/psychoscore_v2/`:

```
checkpoints/lora_performance/
checkpoints/v2_aligned/
```

---

## Verification Checklist

After importing the trained model, verify:

- [ ] `checkpoints/lora_performance/adapter_config.json` exists
- [ ] `checkpoints/lora_performance/adapter_model.bin` exists
- [ ] Run `python scripts/test_v2_inference.py` without errors
- [ ] Generated audio sounds correct
- [ ] Update `config/model_selection.yaml` to point to new checkpoints

---

## Troubleshooting

### "xformers not found"
You're on macOS or CPU. v2 training requires CUDA.

### "CUDA out of memory"
Reduce batch size: `--batch_size 2` or `--batch_size 1`

### "Module not found: audiocraft"
Install audiocraft: `pip install audiocraft`

### Model produces silence
Training may have diverged. Check:
- Loss curve (should decrease)
- Learning rate (try 5e-5 if unstable)
- Data quality (audio files are valid)

---

## Contact

For issues with v2 training:
- Open an issue on the training repo
- Check the main project Wiki: `/wiki/ai/psychoscore/training`
