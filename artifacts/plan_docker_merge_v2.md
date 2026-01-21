# Plan: Merge NER Docker & Enable Mac Compatibility

## Goal
Merge the `ml/psychoscore` NER service into the root `docker-compose.yml` and ensure the Python inference server runs reliably on macOS (CPU-only) by enabling a rule-based fallback when the neural network model is not present or cannot support GPU quantization.

## Problem Analysis
1.  **Architecture Mismatch**: The original config expects NVIDIA Blackwell GPUs. macOS Docker only supports CPU.
2.  **Quantization**: 4-bit quantization (bitsandbytes) is not supported on macOS Docker.
3.  **Missing Checkpoint**: The `checkpoints/psychoscore/final` directory is missing locally, so `server.py` will fail to start/load, blocking the `/generate` endpoint.
4.  **Hidden Fallback**: The `server.py` actually contains a full rule-based generation engine (Trauma→Tempo, RSI→Mode) that *ignores* the loaded model, but the server explicitly blocks requests if the model isn't loaded.

## Proposed Changes

### 1. [Root] Docker Configuration
#### [MODIFY] [docker-compose.yml](file:///Users/jim/Documents/NPM_Music_Conductor_App/docker-compose.yml)
- **Add Service**: `psychoscore-service`
    - Build context: `./ml/psychoscore`
    - Ports: `8001:8000`
    - Environment: `MODEL_PATH=/app/checkpoints/psychoscore/final`
    - **Crucial Change**: Omit `deploy: resources: reservations: devices` (No GPU requirement).

### 2. [ML] Python Server Patching
#### [MODIFY] [ml/psychoscore/inference/server.py](file:///Users/jim/Documents/NPM_Music_Conductor_App/ml/psychoscore/inference/server.py)
- **Soft Fail Model Loading**: If `load()` fails (due to missing checkpoint or CPU float16 issues), log a warning but set a flag `self.using_fallback = True`.
- **Allow Generation**: Update `/generate` endpoint to proceed if `using_fallback` is True, effectively enabling the existing rule-based logic to work without the heavy Neural Net.
- **CPU Optimization**: Force `torch_dtype=torch.float32` if device is "cpu" (prevents potential float16 compatibility errors on some Docker VMs).

## Verification Plan
1.  **Docker Up**: Run `docker-compose up -d --build`.
2.  **Health Check**: Access `http://localhost:8001/health`. Should return `{"status": "healthy", "model_loaded": false}` (or true if it somehow loads).
3.  **Generation Test**: Send a POST to `http://localhost:8001/generate` and receive a valid MIDI base64 string (produced by the rule-based fallback).
