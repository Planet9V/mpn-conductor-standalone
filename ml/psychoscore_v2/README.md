# PSYCHOSCORE v2

> Foundation Model approach to psychometric-conditioned music generation.

## Architecture

```
Psychometric Profile (57D) → Projector MLP → MusicGen-medium + LoRA → Audio
                                    ↓
                              CLAP Ranker → DPO Alignment
```

## Quick Start

```bash
# Install dependencies
pip install -r requirements_v2.txt

# Stage 1: LoRA Pre-training
python train/train_lora.py --config config/config_v2.yaml

# Stage 2: DPO Alignment
python train/train_dpo.py --config config/config_v2.yaml --generate-pairs
python train/train_dpo.py --config config/config_v2.yaml --train

# Inference
python inference/server_v2.py
```

## Components

| Module | Description |
|--------|-------------|
| `models/projector.py` | 57D → 768D continuous projector |
| `models/musicgen_lora.py` | MusicGen with LoRA adapters |
| `models/clap_ranker.py` | CLAP-based preference scoring |
| `train/train_dpo.py` | DPO training script |

## Estimated Improvement

| Metric | v1 | v2 Target |
|--------|-----|-----------|
| Alignment | 60% | 90% |
| Audio Quality | - | FAD < 2.0 |
| Data Scale | 46k | 1M+ |
