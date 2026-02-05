# Test Reports

Local-first storage for test run logs and issue tracking with PostgreSQL sync.

## Directory Structure

```
test-reports/
├── runs/           # Timestamped test run logs (JSON)
├── issues/         # Issue tracking files 
└── README.md       # This file
```

## Usage

### View Test Statistics
```bash
npx ts-node -e "import {getTestStatistics} from './src/lib/test-utils/test-run-logger'; console.log(getTestStatistics())"
```

### Sync to PostgreSQL
```bash
npx ts-node -e "import {syncToDatabase} from './src/lib/test-utils/test-run-logger'; syncToDatabase().then(console.log)"
```

### Create Issue
```bash
npx ts-node -e "import {createTestIssue, saveTestIssue} from './src/lib/test-utils/test-run-logger'; saveTestIssue(createTestIssue('Title', 'Description', 'TP-001', 'high'))"
```

## Database Schema

### test_runs
- `id` - Run identifier (e.g., run_2026-02-05T07-47_abc123)
- `timestamp` - When run started
- `duration` - Total duration in ms
- `passed/failed/skipped/total` - Test counts
- `tests` - JSONB array of individual results
- `prerequisites` - JSONB service status at run time
- `environment` - JSONB with node version, platform, hostname

### test_issues
- `id` - Issue identifier (e.g., ISS-2026-02-001)
- `title/description` - Issue details
- `severity` - low/medium/high/critical
- `status` - open/investigating/resolved
- `resolution/lessons_learned` - Post-resolution notes

## Sync Behavior

1. Tests run → results saved to `runs/*.json`
2. Issues created → saved to `issues/*.json`
3. When DB available → sync unsynced records
4. Mark synced locally to prevent duplicates

Last updated: 2026-02-05 07:55 NZDT
