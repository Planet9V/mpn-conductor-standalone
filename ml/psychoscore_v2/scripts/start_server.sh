#!/bin/bash
# Start PSYCHOSCORE v2 Server

# Navigate to project root
cd "$(dirname "$0")/../../.."

# Activate v2 virtual environment
source ml/psychoscore_v2/venv/bin/activate

# Run Uvicorn server
echo "🚀 Starting Psychoscore v2 Server on port 8002..."
exec python -m uvicorn ml.psychoscore_v2.inference.server_v2:app --host 0.0.0.0 --port 8002 --reload
