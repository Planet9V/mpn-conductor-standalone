# Quick Start: E2E Integration Testing

## 🚀 5-Minute Setup

### Step 1: Start Dev Server (Terminal 1)
```bash
cd /Users/jim/Documents/NPM_Music_Conductor_App
npm run dev
```
Wait for: `Ready on http://localhost:3000`

### Step 2: Run Automated API Tests (Terminal 2)
```bash
npm test tests/api-endpoint-verification.test.ts
```
**Expected**: Tests verify endpoint existence and basic functionality.
**Look for**: 404 errors (missing endpoints) or 500 errors (server issues).

### Step 3: Load Console Monitor (Browser)
1. Open http://localhost:3000/play-library
2. Open DevTools (F12 / Cmd+Option+I)
3. Copy contents of `tests/console-behavior-monitor.js` into Console
4. Press Enter - should see: 🔍 Console Behavior Monitor Started

### Step 4: Execute Manual Test Workflow
Follow `e2e-integration-test-plan.md` Phase 1-4:
1. **Phase 1**: Click "Import from CSV" → Upload test file
2. **Phase 2**: Assign instrument to character
3. **Phase 3**: Generate psychometric score
4. **Phase 4**: Click "Play" and verify audio

### Step 5: Generate Report
In browser console:
```javascript
testMonitor.stop();        // Downloads JSON report
testMonitor.exportAsCSV(); // Downloads network log
```

---

## 📊 What to Look For

### ✅ Success Indicators
- All automated tests PASS
- No 404 errors in network tab
- Console shows successful API responses
- Music plays without errors
- UI updates correctly after each step

### ❌ Failure Indicators
- **404 errors**: Endpoint missing - implement API route
- **500 errors**: Server crash - check backend logs
- **NaN/undefined**: Validation error - check data format
- **No audio**: Tone.js issue - check sample loading
- **Console errors**: Logic bug - check component code

---

## 🐛 Quick Fixes for Common Issues

### Issue: Tests fail with "fetch is not defined"
**Fix**:
```bash
npm install --save-dev node-fetch
```
Add to test file:
```typescript
import fetch from 'node-fetch';
global.fetch = fetch as any;
```

### Issue: Dev server won't start
**Fix**:
```bash
rm -rf .next
npm run dev
```

### Issue: API endpoint returns 404
**Fix**: Create the endpoint file:
```typescript
// Example: src/app/api/mpn/import-scenario/route.ts
export async function POST(request: Request) {
  const body = await request.json();
  // Implementation here
  return Response.json({ success: true });
}
```

### Issue: Console monitor not capturing logs
**Fix**: Reload page and paste script again before performing actions.

---

## 📋 Test Checklist (Use this!)

```
□ Dev server running on :3000
□ Automated tests executed
□ Console monitor loaded
□ Phase 1: CSV Import tested
  □ Modal opens
  □ File uploads
  □ Columns map
  □ Import succeeds
□ Phase 2: Instrument Assignment tested
  □ Instruments list loads
  □ Assignment succeeds
  □ UI updates
□ Phase 3: Psychometric Score tested
  □ Score calculates
  □ Result displays
  □ Data persists
□ Phase 4: Music Playback tested
  □ Music generates
  □ Audio plays
  □ Controls work
□ Reports downloaded
□ Results stored in memory
```

---

## 💾 Store Results

After testing:
```bash
npx @claude-flow/cli@latest memory store \
  --key "test-results-[date]" \
  --value "[paste testMonitor.stop() JSON here]" \
  --namespace investigation \
  --tags "test-results,e2e"
```

---

## 🎯 Next Steps

1. **If tests PASS**: Proceed to Playwright automation
2. **If tests FAIL**: Document failures, create bug tickets
3. **Critical issues**: Fix immediately before continuing
4. **Minor issues**: Log for later improvement

---

## 📞 Need Help?

- **Console errors**: Check browser console for stack traces
- **API errors**: Check terminal running dev server
- **Database errors**: Check database connection and schema
- **Network errors**: Check browser Network tab for request details

---

**Time estimate**: 15-30 minutes for complete test execution
