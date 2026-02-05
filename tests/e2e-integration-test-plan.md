# End-to-End Integration Test Plan
## Musical Scenario Conductor - Complete Workflow Test

**Test Date**: 2026-02-06
**Test Session ID**: integration-test-001
**Tester**: QA Specialist Agent

---

## Test Objective
Verify the complete user workflow from CSV import through instrument assignment, psychometric scoring, to music playback generation.

---

## Test Environment Setup

### Prerequisites
- Development server running on http://localhost:3000
- Browser: Chrome/Firefox with DevTools open
- Network tab recording enabled
- Console logging enabled
- Valid CSV file with musical scenario data

### Test Data Requirements
- Sample CSV with at least 3 characters
- Character traits data (Big Five personality scores)
- Musical scenario metadata

---

## Test Execution Steps

### PHASE 1: Import Wizard (CSV Upload)

#### Step 1.1: Access Import Wizard
**Action**: Navigate to `/play-library` → Click "Import from CSV"

**Expected Behavior**:
- Import wizard modal opens
- File upload interface visible
- Instructions displayed clearly

**Console Checks**:
```javascript
// Look for:
- Component mount logs
- State initialization
- No errors or warnings
```

**Network Checks**:
- No premature API calls
- Static assets loading correctly

**Document**:
- [ ] Modal opens smoothly
- [ ] UI renders completely
- [ ] No console errors
- [ ] File input accepts CSV

---

#### Step 1.2: Upload CSV File
**Action**: Select and upload test CSV file

**Expected Behavior**:
- File validation occurs
- Preview of data shown
- Column mapping interface appears

**Console Checks**:
```javascript
// Look for:
console.log('CSV parsed:', data)
console.log('Columns detected:', columns)
// Check for Papa.parse success/error
```

**Network Checks**:
- File reading happens client-side (no upload request yet)

**Document**:
- [ ] File validates successfully
- [ ] Data preview accurate
- [ ] Column headers detected
- [ ] No parsing errors

---

#### Step 1.3: Map Columns
**Action**: Map CSV columns to required fields (character_name, traits, etc.)

**Expected Behavior**:
- Dropdown selectors for each required field
- Validation messages if required fields missing
- Preview updates with mapping

**Console Checks**:
```javascript
// Look for:
console.log('Column mapping:', mappingConfig)
console.log('Validation status:', isValid)
```

**Document**:
- [ ] All required fields mappable
- [ ] Optional fields handled
- [ ] Validation feedback clear
- [ ] Can proceed to next step

---

#### Step 1.4: Confirm Import
**Action**: Click "Import" or "Save Scenario"

**Expected Behavior**:
- POST request to `/api/mpn/import-scenario` or `/api/mpn/save-scenario`
- Loading state shown
- Success/error notification

**Console Checks**:
```javascript
// Look for:
console.log('Import request:', requestBody)
console.log('Import response:', response)
// Check for any error logs
```

**Network Checks**:
```
POST /api/mpn/import-scenario
Request Body:
{
  "scenario_name": "...",
  "scenario_metadata": {...},
  "characters": [...]
}

Expected Response: 200 OK
{
  "success": true,
  "scenario_id": "...",
  "message": "..."
}
```

**Document**:
- [ ] Request body structure correct
- [ ] Response received successfully
- [ ] scenario_id returned
- [ ] No 500/400 errors
- [ ] Success notification shown

**CRITICAL ISSUES TO CHECK**:
1. Does the API endpoint exist?
2. Is the request body schema correct?
3. Does the response match expected format?
4. Are errors handled gracefully?

---

### PHASE 2: Instrument Assignment

#### Step 2.1: Navigate to Scenario
**Action**: After import, navigate to the newly created scenario

**Expected Behavior**:
- Scenario appears in Play Library list
- Click opens scenario detail view
- Character list visible

**Console Checks**:
```javascript
// Look for:
console.log('Scenario loaded:', scenarioData)
console.log('Characters:', characters)
```

**Network Checks**:
```
GET /api/mpn/scenarios/{id}
Expected Response: 200 OK
{
  "scenario_id": "...",
  "characters": [...],
  "instruments": [...]
}
```

**Document**:
- [ ] Scenario data loads
- [ ] Characters display correctly
- [ ] No loading errors

---

#### Step 2.2: Assign Instrument to Character
**Action**: Select a character → Click "Assign Instrument" → Choose instrument

**Expected Behavior**:
- Instrument selector opens
- List of available instruments shown
- Selection updates character

**Console Checks**:
```javascript
// Look for:
console.log('Assigning instrument:', { characterId, instrumentId })
console.log('Assignment response:', response)
```

**Network Checks**:
```
POST /api/mpn/assign-instrument
Request Body:
{
  "character_id": "...",
  "instrument_id": "...",
  "scenario_id": "..."
}

Expected Response: 200 OK
{
  "success": true,
  "assignment_id": "...",
  "character": {...},
  "instrument": {...}
}
```

**Document**:
- [ ] Instrument list loads
- [ ] Selection updates UI
- [ ] Assignment request succeeds
- [ ] Character shows assigned instrument
- [ ] No duplicate assignments

**CRITICAL ISSUES TO CHECK**:
1. Does `/api/mpn/assign-instrument` endpoint exist?
2. Is character_id correctly passed?
3. Does UI update after assignment?
4. Are validation errors handled?

---

### PHASE 3: Psychometric Score Generation

#### Step 3.1: Trigger Psychometric Calculation
**Action**: Click "Generate Psychometric Score" or similar button

**Expected Behavior**:
- Calculation initiated
- Loading indicator shown
- Progress feedback if long-running

**Console Checks**:
```javascript
// Look for:
console.log('Generating psychometric score for:', characterId)
console.log('Traits used:', characterTraits)
console.log('Psychometric result:', scoreData)
```

**Network Checks**:
```
POST /api/mpn/generate-psychometric-score
Request Body:
{
  "character_id": "...",
  "traits": {
    "openness": 0.8,
    "conscientiousness": 0.7,
    "extraversion": 0.6,
    "agreeableness": 0.75,
    "neuroticism": 0.4
  }
}

Expected Response: 200 OK
{
  "success": true,
  "psychometric_score": 0.72,
  "details": {...}
}
```

**Document**:
- [ ] Request sent correctly
- [ ] Traits data included
- [ ] Score calculated successfully
- [ ] Result displayed in UI
- [ ] Score stored persistently

**CRITICAL ISSUES TO CHECK**:
1. Are Big Five traits correctly extracted?
2. Does the algorithm calculate as expected?
3. Is the score persisted to database?
4. Does UI show meaningful feedback?

---

### PHASE 4: Music Playback Generation

#### Step 4.1: Generate Musical Notation
**Action**: Click "Generate Music" or "Play Scenario"

**Expected Behavior**:
- MPN Conductor invoked
- Musical notation generated
- Playback controls appear

**Console Checks**:
```javascript
// Look for:
console.log('MPN Conductor invoked with:', conductorParams)
console.log('Generated notation:', notationData)
console.log('Playback engine status:', playbackStatus)
```

**Network Checks**:
```
POST /api/mpn/generate-music
Request Body:
{
  "scenario_id": "...",
  "characters": [...],
  "instruments": [...],
  "psychometric_scores": [...]
}

Expected Response: 200 OK
{
  "success": true,
  "notation": "...",  // MusicXML or similar
  "audio_url": "...",  // If pre-rendered
  "playback_config": {...}
}
```

**Document**:
- [ ] Conductor parameters correct
- [ ] Notation generated successfully
- [ ] Playback controls rendered
- [ ] No generation errors

**CRITICAL ISSUES TO CHECK**:
1. Does MPN Conductor receive correct inputs?
2. Is psychometric score used in generation?
3. Do instrument assignments affect output?
4. Is notation format valid?

---

#### Step 4.2: Play Generated Music
**Action**: Click "Play" button in playback controls

**Expected Behavior**:
- Audio playback begins
- Progress indicator updates
- Stop/Pause controls functional

**Console Checks**:
```javascript
// Look for:
console.log('Playback started:', playbackConfig)
console.log('Tone.js initialized:', ToneContext)
console.log('Audio buffer loaded:', audioBuffer)
// Check for Web Audio API errors
```

**Network Checks**:
```
GET /api/audio/rendered-output.mp3  (if pre-rendered)
OR
// Real-time synthesis via Tone.js (client-side)
```

**Document**:
- [ ] Audio plays successfully
- [ ] Playback controls responsive
- [ ] No audio glitches
- [ ] Stop/Pause work correctly
- [ ] Volume controls functional

**CRITICAL ISSUES TO CHECK**:
1. Is Tone.js properly initialized?
2. Are VSCO-2 samples loading?
3. Does audio match expected output?
4. Are there latency issues?

---

## Error Scenarios to Test

### Error 1: Invalid CSV Format
**Action**: Upload malformed CSV

**Expected**:
- Graceful error message
- Specific validation feedback
- No application crash

**Document**:
- [ ] Error caught and displayed
- [ ] User can retry
- [ ] No console errors

---

### Error 2: Missing Required Fields
**Action**: Import CSV without required columns

**Expected**:
- Validation prevents import
- Clear error message indicating missing fields

**Document**:
- [ ] Validation blocks import
- [ ] Error message helpful
- [ ] Can return to mapping step

---

### Error 3: API Endpoint Failure
**Action**: Simulate API failure (disconnect network)

**Expected**:
- Network error caught
- Retry option available
- User-friendly error message

**Document**:
- [ ] Error handling works
- [ ] UI doesn't break
- [ ] Can retry after reconnection

---

### Error 4: Instrument Assignment Conflict
**Action**: Try to assign same instrument to multiple characters

**Expected**:
- Validation prevents conflict OR allows with warning
- Clear feedback to user

**Document**:
- [ ] Conflict detected
- [ ] User notified
- [ ] Can resolve conflict

---

## Success Criteria

### Must Pass:
1. ✅ CSV import completes without errors
2. ✅ All characters imported correctly
3. ✅ Instruments can be assigned
4. ✅ Psychometric scores calculate
5. ✅ Music generates successfully
6. ✅ Audio plays without glitches

### Should Pass:
7. ✅ Error messages are helpful
8. ✅ Loading states provide feedback
9. ✅ Network requests are efficient
10. ✅ UI remains responsive throughout

### Nice to Have:
11. ✅ Animations smooth
12. ✅ Progress indicators accurate
13. ✅ Undo/retry options available
14. ✅ Data persists across sessions

---

## Test Results Template

```
# Test Execution: [Date/Time]

## PHASE 1: Import Wizard
- Step 1.1: [ PASS / FAIL ]
  - Issues: ___
- Step 1.2: [ PASS / FAIL ]
  - Issues: ___
- Step 1.3: [ PASS / FAIL ]
  - Issues: ___
- Step 1.4: [ PASS / FAIL ]
  - Issues: ___

## PHASE 2: Instrument Assignment
- Step 2.1: [ PASS / FAIL ]
  - Issues: ___
- Step 2.2: [ PASS / FAIL ]
  - Issues: ___

## PHASE 3: Psychometric Score
- Step 3.1: [ PASS / FAIL ]
  - Issues: ___

## PHASE 4: Music Playback
- Step 4.1: [ PASS / FAIL ]
  - Issues: ___
- Step 4.2: [ PASS / FAIL ]
  - Issues: ___

## Error Scenarios
- Error 1: [ PASS / FAIL ]
- Error 2: [ PASS / FAIL ]
- Error 3: [ PASS / FAIL ]
- Error 4: [ PASS / FAIL ]

## Critical Issues Found:
1. ___
2. ___
3. ___

## Console Output (attach logs)
## Network Requests (attach HAR file)
## Screenshots (attach for each phase)
```

---

## Next Steps After Testing

1. **Store findings in memory**:
   ```bash
   npx @claude-flow/cli@latest memory store \
     --key "integration-test-results" \
     --value "[test results JSON]" \
     --namespace investigation
   ```

2. **Generate bug reports** for each failure

3. **Prioritize fixes** based on severity:
   - **Critical**: Blocks entire workflow
   - **High**: Major functionality broken
   - **Medium**: Feature works but with issues
   - **Low**: Minor UX improvements

4. **Create TodoWrite** for systematic remediation

---

## Manual Testing Checklist

Before running this test, ensure:
- [ ] Development environment set up
- [ ] Database seeded with test data
- [ ] API endpoints documented
- [ ] Sample CSV files prepared
- [ ] Browser DevTools configured
- [ ] Screen recording software ready (optional)

---

## Automated Test Conversion

After manual testing, convert findings to:
1. **Playwright E2E tests** for regression prevention
2. **API integration tests** for endpoint validation
3. **Unit tests** for business logic
4. **Performance benchmarks** for optimization

---

**End of Test Plan**
