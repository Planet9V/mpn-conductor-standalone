# Plan: Merge NER Docker Container into Root Database

## Goal
Merge the separate `ml/psychoscore` Docker configuration into the main project `docker-compose.yml` so that the App, Database, and NER Service run together in a unified network.

## User Review Required
> [!WARNING]
> The original `psychoscore` configuration specifies **NVIDIA GPU** resources.
> Since you are running on **macOS**, this will likely cause the container to fail to start if kept as-is.
> I propose commenting out the `deploy: resources: reservations: devices: - driver: nvidia` section for the Mac environment, or making it optional.
> **Default Action in this plan**: I will comment out the NVIDIA section to ensure it runs on your Mac.

## Proposed Changes

### [Root]
#### [MODIFY] [docker-compose.yml](file:///Users/jim/Documents/NPM_Music_Conductor_App/docker-compose.yml)
- **Add Service**: `psychoscore-service`
    - Build context: `./ml/psychoscore`
    - Ports: `8001:8000` (External 8001 -> Internal 8000)
    - Volumes: Map `./ml/psychoscore/checkpoints`, `./ml/psychoscore/logs`, etc.
    - Environment: `MODEL_PATH=/app/checkpoints/psychoscore/final`
- **Update Service**: `mpn-app`
    - Update `PSYCHOSCORE_SERVER_URL` to point to the internal container name `http://psychoscore-service:8000` instead of `host.docker.internal`.
    - Add `depends_on`: `psychoscore-service`.

## Verification Plan

### Automated Tests
1.  Run `docker-compose config` to validate the syntax.
2.  (Optional) Run `docker-compose up -d` to verify containers start (if user permits execution).

### Manual Verification
- Verify `mpn-app` logs show successful connection to `psychoscore-service`.
