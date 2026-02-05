# Test Execution Checklist

**Date**: ________________
**Tester**: ________________
**Environment**: Development (localhost:3000)

---

## ✅ Pre-Test Setup

```
□ Development server started: npm run dev
□ Database connection verified
□ Test CSV file prepared (sample data)
□ Browser DevTools opened (F12)
□ Console monitor script loaded
□ Recording started (optional)
```

---

## 📋 Automated Tests

### API Endpoint Verification
```bash
npm test tests/api-endpoint-verification.test.ts
```

**Results**:
```
□ All tests passed
□ Some tests failed (document below)
□ Tests errored (environment issue)

Pass Rate: _____/_____ (___%)
```

**Failed Tests** (if any):
```
Test Name: _____________________
Error: _________________________
Expected: ______________________
Actual: ________________________
```

---

## 🎯 Phase 1: CSV Import Wizard

### Step 1.1: Access Import Wizard
```
□ Navigate to /play-library
□ Click "Import from CSV" button
□ Modal opens smoothly
□ File upload interface visible
□ No console errors

Issues: _________________________
```

### Step 1.2: Upload CSV File
```
□ File input accepts .csv files
□ File validates successfully
□ Data preview displays
□ No parsing errors

Issues: _________________________
```

### Step 1.3: Map Columns
```
□ Column mapping UI renders
□ All required fields available
□ Dropdowns functional
□ Validation feedback clear
□ Can proceed to next step

Issues: _________________________
```

### Step 1.4: Confirm Import
```
□ "Import" button clickable
□ Loading state shows
□ POST /api/mpn/import-scenario sent
□ Response 200 OK received
□ scenario_id returned
□ Success notification shown
□ Scenario appears in list

Network Request:
  Status: _____
  Duration: _____ms
  Response: _____________________

Issues: _________________________
```

**Phase 1 Result**: □ PASS  □ FAIL

---

## 🎯 Phase 2: Instrument Assignment

### Step 2.1: Navigate to Scenario
```
□ Scenario visible in Play Library
□ Click opens scenario detail
□ Characters list displayed
□ GET /api/mpn/scenarios/{id} successful

Issues: _________________________
```

### Step 2.2: Assign Instrument
```
□ "Assign Instrument" button visible
□ Instrument selector opens
□ Instruments list loads
□ Selection updates UI
□ POST /api/mpn/assign-instrument successful
□ Character shows assigned instrument

Network Request:
  Status: _____
  Duration: _____ms
  Response: _____________________

Issues: _________________________
```

**Phase 2 Result**: □ PASS  □ FAIL

---

## 🎯 Phase 3: Psychometric Score Generation

### Step 3.1: Generate Score
```
□ "Generate Score" button visible
□ Button triggers calculation
□ Loading indicator shows
□ POST /api/mpn/generate-psychometric-score sent
□ Score calculated successfully (0-1 range)
□ Result displayed in UI
□ Data persists (refresh page to verify)

Network Request:
  Status: _____
  Duration: _____ms
  Score Returned: _____

Issues: _________________________
```

**Phase 3 Result**: □ PASS  □ FAIL

---

## 🎯 Phase 4: Music Playback Generation

### Step 4.1: Generate Music
```
□ "Generate Music" button visible
□ Button triggers generation
□ Loading indicator shows
□ POST /api/mpn/generate-music sent
□ Notation generated
□ Playback controls appear
□ No generation errors

Network Request:
  Status: _____
  Duration: _____ms
  Notation Length: _____ bytes

Issues: _________________________
```

### Step 4.2: Play Music
```
□ "Play" button clickable
□ Tone.js initializes
□ Audio playback starts
□ Progress indicator updates
□ Stop/Pause controls functional
□ Volume controls work
□ No audio glitches
□ No console errors

Audio Quality:
  □ Excellent
  □ Good
  □ Acceptable
  □ Poor (describe below)

Issues: _________________________
```

**Phase 4 Result**: □ PASS  □ FAIL

---

## 🐛 Error Scenario Testing

### Error 1: Invalid CSV Format
```
□ Upload malformed CSV
□ Graceful error message shown
□ Specific validation feedback
□ Can retry
□ No app crash

Issues: _________________________
```

### Error 2: Missing Required Fields
```
□ Import CSV without required columns
□ Validation prevents import
□ Error message helpful
□ Can return to mapping

Issues: _________________________
```

### Error 3: API Failure Simulation
```
□ Disconnect network
□ Attempt API operation
□ Network error caught
□ User-friendly message
□ Retry option available
□ UI doesn't break

Issues: _________________________
```

### Error 4: Duplicate Assignment
```
□ Assign same instrument twice
□ Conflict detected (or allowed)
□ User notified
□ Can resolve conflict

Issues: _________________________
```

**Error Handling Result**: □ PASS  □ FAIL

---

## 📊 Console Monitor Report

### Generate Reports
```javascript
// In browser console:
const report = testMonitor.stop();        // JSON report
testMonitor.exportAsCSV();                // Network CSV
```

### Critical Issues Detected
```
□ No critical issues (🎉)
□ Missing endpoints (404s): _____
□ Server errors (500s): _____
□ Unhandled rejections: _____
□ Console errors: _____
□ Excessive warnings: _____

Details: _________________________
```

### Network Statistics
```
Total Requests: _____
Successful (2xx): _____
Client Errors (4xx): _____
Server Errors (5xx): _____
Average Duration: _____ms
```

---

## 📈 Overall Test Results

### Summary
```
Total Phases: 4
Phases Passed: _____
Phases Failed: _____
Pass Rate: _____%

Total Steps: 9
Steps Passed: _____
Steps Failed: _____
Pass Rate: _____%

Error Scenarios: 4
Scenarios Passed: _____
Scenarios Failed: _____
```

### Severity Breakdown
```
CRITICAL Issues (workflow blocked): _____
HIGH Issues (major functionality): _____
MEDIUM Issues (feature degraded): _____
LOW Issues (minor UX): _____
```

### Final Verdict
```
□ READY FOR PRODUCTION
□ READY WITH MINOR FIXES
□ REQUIRES MAJOR FIXES
□ NOT READY - CRITICAL ISSUES
```

---

## 🔧 Issues Requiring Immediate Fix

### Issue #1
```
Title: _________________________
Severity: □ CRITICAL  □ HIGH  □ MEDIUM  □ LOW
Phase: _________________________
Steps to Reproduce:
1. _________________________
2. _________________________
3. _________________________

Expected: _________________________
Actual: _________________________
Console Output: _________________________
Network Request: _________________________
Fix Required: _________________________
```

### Issue #2
```
Title: _________________________
Severity: □ CRITICAL  □ HIGH  □ MEDIUM  □ LOW
Phase: _________________________
Steps to Reproduce:
1. _________________________
2. _________________________
3. _________________________

Expected: _________________________
Actual: _________________________
Console Output: _________________________
Network Request: _________________________
Fix Required: _________________________
```

### Issue #3
```
Title: _________________________
Severity: □ CRITICAL  □ HIGH  □ MEDIUM  □ LOW
Phase: _________________________
Steps to Reproduce:
1. _________________________
2. _________________________
3. _________________________

Expected: _________________________
Actual: _________________________
Console Output: _________________________
Network Request: _________________________
Fix Required: _________________________
```

---

## 💾 Store Results in Memory

```bash
# After completing tests, store results
npx @claude-flow/cli@latest memory store \
  --key "test-results-2026-02-06" \
  --value "[paste testMonitor JSON here]" \
  --namespace patterns \
  --tags "test-results,e2e,2026-02-06"
```

---

## 📎 Attachments Checklist

```
□ Console monitor JSON report downloaded
□ Network requests CSV exported
□ Screenshots captured for each phase
□ Screen recording (if applicable)
□ Console output copied
□ Network HAR file exported (optional)
□ Test results stored in memory
```

---

## ✍️ Tester Notes

Additional observations, insights, or recommendations:

```
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
```

---

## 🎯 Next Actions

Based on test results:

1. **Immediate**: _________________________
2. **Short-term**: _________________________
3. **Long-term**: _________________________
4. **Nice-to-have**: _________________________

---

**Test Completed**: ________________ (date/time)
**Total Duration**: ________________ (minutes)
**Tester Signature**: ________________
