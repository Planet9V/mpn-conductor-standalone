# Cyborg Conductor - MPS Development Image
# For macOS Apple Silicon development

FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    fluidsynth \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements_v2.txt .
RUN pip install --no-cache-dir -r requirements_v2.txt
RUN pip install --no-cache-dir fastapi uvicorn diffusers accelerate

# Copy source
COPY . .

# Environment
ENV PLANNER_PATH=/app/models/dpo_planner
ENV OUTPUT_DIR=/app/output
ENV AUDIO_MODEL=audioldm

# Expose API port
EXPOSE 8000

# Run API server
CMD ["uvicorn", "scripts.serve:app", "--host", "0.0.0.0", "--port", "8000"]
