FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements_v2.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements_v2.txt

# Copy application code
COPY . .

# Create directories for models and output
RUN mkdir -p /app/checkpoints /app/output

# Expose port
EXPOSE 8002

# Run server
CMD ["python", "inference/server_v2.py"]
