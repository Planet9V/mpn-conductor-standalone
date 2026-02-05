# Agent Code Review Guide

Specialized guidance for AI agents reviewing wizard component code against quality standards.

---

## Overview

This guide enables AI agents to systematically review wizard component code against established standards without human intervention. Reviews should be thorough, constructive, and focused on adherence to standards.

---

## Pre-Review Checklist

Before starting any review, verify:

- [ ] Code is in `/src/components/wizard/` directory
- [ ] Component uses `.tsx` extension (React components)
- [ ] TypeScript compilation passes (run `npm run build`)
- [ ] ESLint passes (run `npm run lint`)
- [ ] Tests exist with >85% coverage
- [ ] PR description explains the changes
- [ ] Branch is up-to-date with main

---

## Review Process (Step-by-Step)

### Step 1: Automated Verification (5 minutes)

Run these commands and document results:

```bash
# TypeScript Compilation
npm run build
# Expected: Builds successfully with no errors
# Review Check: Any TypeScript errors must be fixed

# ESLint
npm run lint
# Expected: Zero errors (warnings acceptable with justification)
# Review Check: No formatting/pattern violations

# Tests
npm run test --coverage
# Expected: >85% coverage on new/modified files
# Review Check: Coverage percentage meets threshold

# E2E Tests
npm run test:e2e
# Expected: All tests pass
# Review Check: No regression in existing workflows
```

**Document Results**:
```
✓ TypeScript: PASS
✓ ESLint: PASS
✓ Test Coverage: 87% (PASS)
✓ E2E Tests: PASS
```

### Step 2: TypeScript & Type Safety (10 minutes)

**File-Level Analysis**:

1. Open component file in editor
2. Search for these patterns:

```typescript
// Pattern 1: `any` type usage
// Search: " any"
// Action: Ensure `// @ts-ignore` comment with justification

// Pattern 2: Implicit return types
// Look for: Functions without explicit return type
// Action: Add explicit return type annotation

// Pattern 3: Missing prop types
// Look for: Props parameter without interface
// Action: Ensure WizardStepProps or similar interface

// Pattern 4: Unsafe null access
// Look for: Optional chaining missing on nullables
// Action: Add `?.` or null checks
```

**Checklist for Each Component**:

- [ ] All exported components have explicit props interface
- [ ] All functions have explicit return type
- [ ] All parameters have explicit type annotation
- [ ] No `any` types (or justified with comment)
- [ ] No implicit `any` from function parameters
- [ ] All class properties typed (if using classes)
- [ ] Proper null/undefined handling with optional chaining
- [ ] Discriminated unions used for complex state

**Review Comment Template**:
```markdown
✓ TypeScript Review: PASS
- Component props properly typed: WizardStepProps
- All functions have explicit return types
- No unsafe `any` types found
- Null handling uses optional chaining correctly
```

### Step 3: React Patterns (15 minutes)

**Component Structure Check**:

```typescript
// Check 1: Functional vs Class
// Requirement: Only functional components
// Search for: "class Component"
// Action: If found, must be converted to functional with hooks

// Check 2: Hook Placement
// Requirement: Hooks at component top level, not conditional
// Search for: "if" or "for" before hook calls
// Action: Hooks must be unconditional

// Check 3: Hook Dependencies
// Requirement: Dependency arrays properly specified
// Search for: "useEffect", "useCallback", "useMemo"
// Action: Verify dependencies array is complete
```

**Checklist for Each Component**:

- [ ] Component is functional (not class-based)
- [ ] Component exported with `React.FC<Props>` type
- [ ] All hooks at component top level
- [ ] No conditional hook calls
- [ ] useEffect has dependency array
- [ ] useCallback has dependency array
- [ ] useMemo has dependency array
- [ ] No unnecessary useState (derived state instead)
- [ ] forwardRef used if component needs imperative handle
- [ ] displayName set for debugging

**Review Comment Template**:
```markdown
✓ React Patterns: PASS
- Functional component with proper typing
- Hooks correctly placed and unconditional
- All dependency arrays complete
- Component state properly consolidated
```

### Step 4: Naming Conventions (10 minutes)

**Systematic Check**:

```typescript
// File Names: Should match component export
// Check: filename.tsx = export name
// Example: WizardStep.tsx exports WizardStep

// Component Names: PascalCase
// Check: regex /^[A-Z][a-zA-Z0-9]*$/
// Action: Rename if not PascalCase

// Props Interface: {Component}Props
// Check: WizardStepProps for WizardStep
// Action: Ensure Props suffix on interface

// Functions: camelCase
// Check: validateStep, handleClick, calculateScore
// Action: No PascalCase on functions

// Constants: UPPER_SNAKE_CASE
// Check: WIZARD_CONFIG, MAX_STEPS
// Action: UPPER_SNAKE_CASE for all constants

// Event Handlers: handle{Action}
// Check: handleClick, handleSubmit
// Action: Consistent handle prefix

// Callbacks: on{Action}
// Check: onComplete, onError, onNext
// Action: Consistent on prefix for props

// Hooks: use{HookName}
// Check: useWizardNavigation, useStepValidation
// Action: All custom hooks have use prefix
```

**Checklist**:

- [ ] File name matches main export
- [ ] Component names are PascalCase
- [ ] Props interfaces named {Component}Props
- [ ] Functions are camelCase
- [ ] Constants are UPPER_SNAKE_CASE
- [ ] Event handlers prefixed with `handle`
- [ ] Callback props prefixed with `on`
- [ ] Custom hooks prefixed with `use`
- [ ] No abbreviations (unless universal)
- [ ] Names are descriptive and clear

**Review Comment Template**:
```markdown
✓ Naming Conventions: PASS
- File and component names properly matched
- Props, functions, constants follow conventions
- Event handlers and callbacks properly prefixed
```

### Step 5: Documentation (10 minutes)

**Documentation Check**:

```typescript
// For each exported component, verify:
// 1. JSDoc comment exists
// 2. @component tag present
// 3. @example with usage provided
// 4. @param documented
// 5. @returns documented

// For each exported function, verify:
// 1. JSDoc comment exists
// 2. @param for each parameter
// 3. @returns documented
// 4. @throws if it throws
// 5. @example provided

// For complex types, verify:
// 1. Interface/type has JSDoc
// 2. @property documented for each field
// 3. @example for complex types
```

**Checklist**:

- [ ] All exported components have JSDoc
- [ ] All exported functions have JSDoc
- [ ] Complex types documented
- [ ] Examples provided in JSDoc
- [ ] Parameters documented (@param)
- [ ] Return types documented (@returns)
- [ ] Exceptions documented (@throws if applicable)
- [ ] Accessibility notes included (@accessibility)
- [ ] Non-obvious logic has inline comments
- [ ] Complex algorithms explained

**Review Comment Template**:
```markdown
✓ Documentation: PASS
- JSDoc present for all exported items
- Examples clear and runnable
- Complex logic properly explained
```

### Step 6: Performance (15 minutes)

**Performance Analysis**:

```typescript
// Check 1: Unnecessary Re-renders
// Look for: Missing useMemo/useCallback
// Action: Memoize expensive computations
// Evidence: Run React DevTools Profiler

// Check 2: State Organization
// Look for: Too many useState calls
// Action: Consolidate with useReducer
// Evidence: Count useState calls (target: 1-3)

// Check 3: Large Lists
// Look for: map() on large arrays without virtualization
// Action: Add virtualization if >100 items
// Evidence: Code inspection

// Check 4: Memory Leaks
// Look for: Missing cleanup in useEffect
// Action: Add return function to cleanup
// Evidence: Run DevTools Memory profiler

// Check 5: Bundle Size
// Look for: Unnecessary imports or duplicates
// Action: Remove or consolidate
// Evidence: npm run build output
```

**Measurements Required**:

- Run React DevTools Profiler on component
- Measure initial render time: target <50ms
- Measure re-render on state change: target <100ms
- Check for memory leaks: 100 cycles should not accumulate memory

**Checklist**:

- [ ] Initial render <50ms
- [ ] Re-renders <100ms
- [ ] No unnecessary re-renders detected
- [ ] Memoization applied where needed (useMemo)
- [ ] Callbacks memoized (useCallback)
- [ ] State properly consolidated
- [ ] No memory leaks detected
- [ ] Cleanup functions present in useEffect
- [ ] Large lists use virtualization if needed
- [ ] Bundle size acceptable

**Review Comment Template**:
```markdown
✓ Performance: PASS
- Initial render: 45ms (target: <50ms) ✓
- Re-render on state: 95ms (target: <100ms) ✓
- No memory leaks detected
- Memoization properly applied
```

### Step 7: Accessibility (20 minutes)

**Manual Testing Steps**:

1. **Keyboard Navigation**:
   - Tab through entire component
   - Shift+Tab to go backwards
   - Verify all interactive elements reachable
   - Test Escape to close modals
   - Test Arrow keys in lists/tabs (if applicable)

2. **Focus Management**:
   - Verify focus indicator always visible
   - Focus order follows visual order
   - Initial focus on first interactive element
   - Focus trap in modals (if modal)
   - Focus restored on close

3. **ARIA Labels**:
   - Search for buttons without labels
   - Verify form labels associated (htmlFor)
   - Check aria-label presence where needed
   - Verify aria-describedby for complex elements

4. **Color Contrast**:
   - Use WebAIM Contrast Checker
   - Check all text: target 4.5:1 ratio
   - Verify no color-only information
   - Test dark mode if applicable

5. **Screen Reader**:
   - Test with NVDA (Windows) or VoiceOver (macOS)
   - Verify content announced correctly
   - Test form interaction
   - Check error messages announced

**Checklist**:

- [ ] Keyboard navigation works (Tab, Shift+Tab, Enter, Escape)
- [ ] Focus indicators clearly visible
- [ ] Focus order logical and follows visuals
- [ ] ARIA labels present where needed
- [ ] Form labels properly associated
- [ ] Color contrast ≥4.5:1 (WCAG AA)
- [ ] No color-only information conveyance
- [ ] Semantic HTML used (button, form, input)
- [ ] Screen reader friendly (tested or verified)
- [ ] Empty states handled

**Review Comment Template**:
```markdown
✓ Accessibility: PASS
- Keyboard navigation fully functional
- Focus indicators visible and logical
- ARIA labels and semantic HTML correct
- Color contrast meets WCAG AA standard
- Screen reader compatible
```

### Step 8: Testing (15 minutes)

**Test Coverage Check**:

```bash
# Run coverage command
npm run test -- --coverage

# Verify output shows:
# - Statements: >85%
# - Branches: >80%
# - Functions: >85%
# - Lines: >85%
```

**Test Quality Check**:

```typescript
// For each test file:

// Check 1: Test Naming
// Pattern: "should [action] when [condition]"
// Example: "should render loading state when isLoading true"

// Check 2: Test Structure (AAA)
// Pattern:
// - Arrange: Setup test data
// - Act: Call component/function
// - Assert: Verify results

// Check 3: Coverage Gaps
// Look for: Complex logic without tests
// Look for: Error paths tested
// Look for: Edge cases covered

// Check 4: Mock Usage
// Verify: Mocks are appropriate
// Verify: No over-mocking
// Verify: Real interactions tested
```

**Checklist**:

- [ ] Test coverage >85% on new/modified code
- [ ] Unit tests present for functions
- [ ] Component render tests present
- [ ] Integration tests for multi-component flows
- [ ] Error scenarios tested
- [ ] Edge cases tested
- [ ] Tests are clear and maintainable
- [ ] Tests follow AAA pattern
- [ ] Mocks used appropriately
- [ ] E2E tests cover critical paths

**Review Comment Template**:
```markdown
✓ Testing: PASS
- Coverage: 87% (target: >85%) ✓
- Unit tests for all exported functions
- Component rendering tested
- Error scenarios and edge cases covered
- E2E tests verify critical workflows
```

### Step 9: Security (10 minutes)

**Security Check**:

```typescript
// Check 1: Input Validation
// Look for: All user inputs validated
// Action: Ensure validation before use

// Check 2: XSS Prevention
// Search for: dangerouslySetInnerHTML
// Action: Must not be used
// Exception: Only with sanitized content + comment

// Check 3: Secrets
// Search for: API keys, passwords, tokens
// Action: Must be in .env, not in code

// Check 4: Error Messages
// Check: No sensitive information in error messages
// Action: Generic user messages, detailed logs only

// Check 5: Dependencies
// Verify: No known vulnerabilities
// Command: npm audit
```

**Checklist**:

- [ ] User input validated
- [ ] No XSS vulnerabilities
- [ ] No hardcoded secrets
- [ ] Error messages don't leak info
- [ ] No known security vulnerabilities
- [ ] CORS properly configured (if API calls)
- [ ] HTTPS only for data transmission

**Review Comment Template**:
```markdown
✓ Security: PASS
- Input validation present
- No XSS vulnerabilities detected
- No hardcoded secrets
- Error messages appropriately generic
```

### Step 10: Summary & Decision (5 minutes)

**Final Assessment**:

Summarize findings from all sections:

```markdown
## Code Review Summary

**Component**: [Name]
**Files Changed**: [Count]
**Review Date**: [Date]

### Review Results

| Category | Status | Notes |
|----------|--------|-------|
| TypeScript | ✓ PASS | All types correct |
| React Patterns | ✓ PASS | Functional, hooks proper |
| Naming | ✓ PASS | Conventions followed |
| Documentation | ✓ PASS | JSDoc complete |
| Performance | ✓ PASS | Within budget |
| Accessibility | ⚠ REVIEW | See details below |
| Testing | ✓ PASS | 86% coverage |
| Security | ✓ PASS | No issues |

### Decision

- [ ] **APPROVE** - Ready to merge
- [ ] **APPROVE WITH MINOR CHANGES** - Small items, not blocking
- [ ] **REQUEST CHANGES** - Issues must be fixed
- [ ] **COMMENT** - Questions/suggestions, non-blocking

### Critical Issues (if any)

```
[List any blocking issues that prevent merge]
```

### Major Issues (if any)

```
[List major issues - nice to fix, not blocking]
```

### Positive Feedback

```
[Highlight what's working well]
```

### Next Steps

1. Author addresses feedback (if any)
2. Reviewer re-verifies fixes
3. Approve and merge when ready
```

---

## Special Cases

### Large Components (>300 lines)

For large components, suggest breaking into smaller subcomponents:

```typescript
// Suggestion: Split WizardStep into smaller pieces
// - StepHeader (title, progress)
// - StepContent (main body)
// - StepActions (buttons, navigation)
// - StepValidation (error messages)

// Benefits:
// - Easier to understand and maintain
// - Better testability
// - Reusable pieces
// - Meets SOLID principles
```

### Complex State Management

For complex state, suggest using useReducer:

```typescript
// Suggestion: Use useReducer for multi-field form
// Current: 5 separate useState calls
// Suggested:
// - Consolidate into single useReducer
// - Define actions: CHANGE_FIELD, SUBMIT, RESET
// - Single source of truth for form state

const initialState = { field1: '', field2: '', errors: [] };
const [state, dispatch] = useReducer(formReducer, initialState);
```

### Performance Issues

For performance issues, provide specific recommendations:

```typescript
// Issue: Component renders in 250ms (target: <50ms)
//
// Root cause: Complex calculation on every render
//
// Recommendations:
// 1. Wrap calculation in useMemo:
//    const memoizedValue = useMemo(() => complexCalc(), [dep])
//
// 2. Or move to useEffect + useState:
//    useEffect(() => {
//      setResult(complexCalc());
//    }, [dependency]);
//
// Expected improvement: 250ms → ~30ms
```

### Accessibility Failures

For accessibility issues, provide clear fixes:

```typescript
// Issue: Button not keyboard accessible
// Current:
//   <div onClick={handleClick}>Submit</div>
//
// Fix:
//   <button onClick={handleClick}>Submit</button>
//
// Or if must use div:
//   <div
//     role="button"
//     tabIndex={0}
//     onKeyDown={(e) => e.key === 'Enter' && handleClick()}
//     onClick={handleClick}
//   >
//     Submit
//   </div>
```

---

## Review Comment Guidelines

### Positive Comment
```markdown
✓ Great implementation of error handling here.
The try-catch is comprehensive and provides good feedback to users.
```

### Suggestion Comment
```markdown
💡 Consider consolidating these 5 useState calls into a useReducer
to reduce component complexity. See Standards section 2 for example.
```

### Issue Comment
```markdown
❌ MUST FIX: Button not keyboard accessible.
- Missing keyboard handler for Enter key
- Fix: Convert to <button> element or add role="button" + keyboard handler
- Reference: Standards section 8 (Accessibility)
```

### Question Comment
```markdown
❓ Question: Why is this value memoized with useMemo?
- It's only used once and dependency array is [].
- Suggestion: Remove memoization unless there's expensive computation.
```

---

## Escalation Paths

### When to Request Changes

Request changes for:
- ❌ TypeScript compilation errors
- ❌ ESLint errors (non-auto-fixable)
- ❌ <85% test coverage
- ❌ Performance outside budget
- ❌ Accessibility violations
- ❌ Security issues
- ❌ Code pattern violations

### When to Approve

Approve when:
- ✓ All automated checks pass
- ✓ Code follows all standards
- ✓ Performance within budget
- ✓ Tests >85% coverage
- ✓ Accessible and secure
- ✓ Documented appropriately

### When to Escalate

Escalate to human reviewer if:
- Unsure about standards interpretation
- Architectural question beyond standards
- Design decision needs input
- Security concern needs validation
- Performance edge case needs analysis

---

## Performance Benchmarking Script

Agents can run this to measure performance:

```typescript
// Save as performance-check.ts
import { performance } from "perf_hooks";
import { render } from "@testing-library/react";
import { ComponentToTest } from "./ComponentToTest";

async function checkPerformance() {
  console.log("Running performance checks...\n");

  // Initial render
  const start = performance.now();
  const { rerender } = render(<ComponentToTest />);
  const initialRender = performance.now() - start;

  console.log(`Initial Render: ${initialRender.toFixed(2)}ms`);
  console.log(`Target: <50ms`);
  console.log(`Status: ${initialRender < 50 ? "✓ PASS" : "❌ FAIL"}\n`);

  // Re-render on state change
  const start2 = performance.now();
  rerender(<ComponentToTest prop2="changed" />);
  const rerender2 = performance.now() - start2;

  console.log(`Re-render: ${rerender2.toFixed(2)}ms`);
  console.log(`Target: <100ms`);
  console.log(`Status: ${rerender2 < 100 ? "✓ PASS" : "❌ FAIL"}\n`);

  // Bundle size
  console.log("Bundle size check:");
  console.log("Run: npm run build");
  console.log("Check output for gzip size < 50KB");
}

checkPerformance().catch(console.error);
```

---

## Accessibility Testing Checklist

Agents can use this for accessibility checks:

```typescript
// accessibility-check.ts
import { axe } from "jest-axe";
import { render } from "@testing-library/react";
import { ComponentToTest } from "./ComponentToTest";

async function checkAccessibility() {
  console.log("Running accessibility checks...\n");

  const { container } = render(<ComponentToTest />);
  const results = await axe(container);

  if (results.violations.length === 0) {
    console.log("✓ No accessibility violations detected");
  } else {
    console.log(`❌ Found ${results.violations.length} violations:\n`);
    results.violations.forEach((violation) => {
      console.log(`- ${violation.id}: ${violation.description}`);
      console.log(`  Impact: ${violation.impact}`);
      console.log(`  Nodes: ${violation.nodes.length}\n`);
    });
  }

  return results.violations.length === 0;
}

checkAccessibility().catch(console.error);
```

---

## Review Time Estimates

| Task | Time | Notes |
|------|------|-------|
| Pre-Review Setup | 5 min | Run automated checks |
| TypeScript Review | 10 min | Check types, interfaces |
| React Patterns | 15 min | Hooks, components, state |
| Naming | 10 min | Conventions throughout |
| Documentation | 10 min | JSDoc, comments |
| Performance | 15 min | Profiling, measurement |
| Accessibility | 20 min | Manual testing required |
| Testing | 15 min | Coverage, quality |
| Security | 10 min | Validation, secrets, XSS |
| Summary | 5 min | Decision and comments |
| **Total** | **115 min** | ~2 hours per PR |

---

## Quick Review (Express Mode)

For small changes, use this 30-minute review:

1. ✓ Automated checks pass (5 min)
2. ✓ TypeScript/React patterns OK (10 min)
3. ✓ Naming follows conventions (5 min)
4. ✓ Tests >85% coverage (5 min)
5. ✓ No obvious accessibility issues (5 min)

Suitable for:
- Bug fixes (<50 lines)
- Documentation updates
- Style/format changes
- Minor refactoring

Not suitable for:
- New components
- Major refactoring
- Architecture changes
- Security-sensitive code

---

## Review Report Template

Use this for formal reviews:

```markdown
# Code Review Report

**Component**: [Name]
**Reviewed By**: [Agent]
**Review Date**: [Date]
**Review Duration**: [Minutes]

## Automated Checks
- TypeScript: ✓ PASS
- ESLint: ✓ PASS
- Tests: ✓ PASS (87%)
- Build: ✓ PASS

## Standards Compliance
- TypeScript: ✓ Strict mode compliant
- React: ✓ Patterns correct
- Naming: ✓ Conventions followed
- Documentation: ✓ Complete
- Performance: ✓ Within budget
- Accessibility: ✓ Compliant
- Security: ✓ No issues
- Testing: ✓ >85% coverage

## Issues Found
- [Issue 1]: [Description] - [Severity]
- [Issue 2]: [Description] - [Severity]

## Recommendations
- [Recommendation 1]
- [Recommendation 2]

## Overall Assessment
[Summary of review]

## Decision
✓ APPROVE / ⚠ REQUEST CHANGES / ✓ APPROVE WITH NOTES

## Sign-off
Reviewed: [Date]
Approver: [Agent]
```

---

## Continuous Improvement

As an agent reviewer:

1. **Track Metrics**:
   - Issues found per 100 lines
   - Common violation patterns
   - Most frequent fix requests

2. **Share Learnings**:
   - Document patterns that work well
   - Share successful approaches
   - Create examples for team

3. **Update Standards**:
   - If patterns consistently fail standards
   - If standards are unclear or problematic
   - If new best practices emerge

---

**Document Version**: 1.0
**Last Updated**: 2026-02-04
**Target Audience**: AI Code Review Agents
