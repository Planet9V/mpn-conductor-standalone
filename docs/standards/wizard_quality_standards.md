# Wizard Quality Standards

## Overview

This document defines the coding standards, review processes, quality gates, performance budgets, and accessibility requirements for the wizard implementation in the MPN Conductor application.

**Document Version**: 1.0
**Last Updated**: 2026-02-04
**Scope**: All code in `/src/components/wizard/` and related integration points

---

## 1. TypeScript Strict Mode Requirements

### Compiler Settings

All wizard code must be compiled with TypeScript strict mode enabled. Reference: `/tsconfig.json` in project root.

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

### Requirements

- No `any` types allowed without explicit `// @ts-ignore` comment with justification
- All function parameters must have explicit type annotations
- All return types must be explicitly declared
- All class properties must have type annotations
- Use `unknown` instead of `any` when type is genuinely unknown
- Use discriminated unions for type-safe state management

### Examples

```typescript
// ✅ CORRECT
interface WizardStepProps {
  stepNumber: number;
  title: string;
  onNext: (data: StepData) => Promise<void>;
  onPrevious: () => void;
  isLoading: boolean;
}

const WizardStep: React.FC<WizardStepProps> = ({
  stepNumber,
  title,
  onNext,
  onPrevious,
  isLoading,
}) => {
  // Implementation
  return null;
};

// ❌ INCORRECT
const WizardStep = (props: any) => {
  return null;
};

// ❌ INCORRECT
function handleStepChange(data) {
  // Missing parameter type
  return process(data);
}
```

---

## 2. React Component Patterns

### Functional Components Only

All wizard components must be functional components using React hooks. No class components allowed.

### Component Structure

```typescript
// ✅ STANDARD PATTERN

import * as React from "react";
import { cn } from "@/lib/utils";
import type { FC } from "react";

/**
 * WizardStep provides a single step within the wizard workflow.
 * Handles rendering content, validation, and navigation.
 *
 * @component
 * @example
 * ```tsx
 * <WizardStep
 *   stepNumber={1}
 *   title="Choose Instruments"
 *   onNext={handleNextStep}
 *   isActive={currentStep === 1}
 * />
 * ```
 */
interface WizardStepProps {
  stepNumber: number;
  title: string;
  onNext: (data: StepData) => Promise<void>;
  onPrevious: () => void;
  isActive: boolean;
  isLoading?: boolean;
}

const WizardStep: FC<WizardStepProps> = ({
  stepNumber,
  title,
  onNext,
  onPrevious,
  isActive,
  isLoading = false,
}) => {
  const [localData, setLocalData] = React.useState<StepData | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Only re-run when isActive changes
  React.useEffect(() => {
    if (isActive) {
      // Initialize step data
    }
  }, [isActive]);

  const handleSubmit = async (): Promise<void> => {
    try {
      setError(null);
      if (!localData) {
        throw new Error("No data to submit");
      }
      await onNext(localData);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
    }
  };

  if (!isActive) {
    return null;
  }

  return (
    <div className={cn("wizard-step", { "opacity-50": isLoading })}>
      <h2>{title}</h2>
      {/* Content */}
      <button onClick={handleSubmit} disabled={isLoading}>
        Next
      </button>
    </div>
  );
};

WizardStep.displayName = "WizardStep";

export { WizardStep };
export type { WizardStepProps };
```

### Hook Usage Rules

- Hooks must be called at the top level of the component
- Custom hooks must be prefixed with `use` (e.g., `useWizardNavigation`)
- Dependency arrays must be explicitly specified for `useEffect` and `useCallback`
- No conditional hook calls
- Minimize number of state variables by using derived state where possible

```typescript
// ✅ CORRECT
const [wizardState, setWizardState] = React.useState<WizardState>(
  initialState
);
const currentStep = React.useMemo(
  () => wizardState.steps[wizardState.currentStepIndex],
  [wizardState]
);

// ❌ INCORRECT
const [step, setStep] = React.useState(0);
const [stepData, setStepData] = React.useState(null);
const [loading, setLoading] = React.useState(false);
const [errors, setErrors] = React.useState([]);
// Too many state variables - consolidate!
```

### Forward Refs for Complex Components

Use `forwardRef` when component needs to expose imperative methods:

```typescript
interface WizardHandle {
  validateStep: () => boolean;
  reset: () => void;
}

const Wizard = React.forwardRef<WizardHandle, WizardProps>(
  ({ steps, onComplete }, ref) => {
    const [currentIndex, setCurrentIndex] = React.useState(0);

    React.useImperativeHandle(ref, () => ({
      validateStep: () => {
        // Validation logic
        return true;
      },
      reset: () => {
        setCurrentIndex(0);
      },
    }));

    return <div>{/* content */}</div>;
  }
);

Wizard.displayName = "Wizard";
export { Wizard };
```

---

## 3. Naming Conventions

### Files and Directories

```
src/components/wizard/
├── Wizard.tsx              # Main container component
├── steps/
│   ├── Step1Instruments.tsx
│   ├── Step2Configuration.tsx
│   ├── Step3Preview.tsx
│   └── __tests__/
│       └── Step1Instruments.test.tsx
├── hooks/
│   ├── useWizardNavigation.ts
│   ├── useStepValidation.ts
│   └── useWizardState.ts
├── types/
│   ├── wizard.ts
│   └── steps.ts
├── utils/
│   ├── validation.ts
│   └── stateManagement.ts
├── __tests__/
│   ├── Wizard.test.tsx
│   └── integration.test.tsx
└── styles/
    └── wizard.css (if needed)
```

### Component Names

- Use PascalCase for component names: `WizardStep`, `InstrumentSelector`
- Use descriptive names that indicate purpose
- Avoid abbreviations unless universally known
- Pair components with their type exports

```typescript
// ✅ CORRECT
export { WizardContainer };
export type { WizardContainerProps };

// ❌ INCORRECT
export { WC }; // Too abbreviated
```

### Props Interface Names

- Append `Props` suffix: `WizardStepProps`, `ButtonProps`
- Group props logically (data, callbacks, ui state, accessibility)

```typescript
interface WizardStepProps {
  // Data props
  stepNumber: number;
  title: string;
  content: React.ReactNode;

  // Callback props
  onNext: (data: StepData) => Promise<void>;
  onPrevious: () => void;

  // UI state props
  isActive: boolean;
  isLoading?: boolean;
  error?: string | null;

  // Accessibility props
  "aria-label"?: string;
  "aria-describedby"?: string;
}
```

### Handler Function Names

- Use `handle` prefix for event handlers: `handleNext`, `handlePrevious`
- Use `on` prefix for callback props: `onNext`, `onPrevious`
- Be specific about what they handle

```typescript
// ✅ CORRECT
const handleStepValidation = async (): Promise<void> => {};
const onStepComplete = (data: StepData): void => {};

// ❌ INCORRECT
const handle = (): void => {}; // Too vague
const onEvent = (): void => {}; // Too vague
```

### Hook Names

- Prefix with `use`: `useWizardState`, `useStepValidation`
- Describe what the hook does: `useAsync` not `useFetch`

```typescript
// ✅ CORRECT
const useWizardNavigation = (): WizardNavigation => {};
const useStepValidation = (data: unknown): ValidationResult => {};

// ❌ INCORRECT
const wizard = (): State => {}; // Missing 'use' prefix
const val = (data: unknown): Result => {}; // Missing 'use', too abbreviated
```

### Constants

- Use UPPER_SNAKE_CASE for constants
- Group related constants in objects

```typescript
// ✅ CORRECT
const WIZARD_CONFIG = {
  STEP_COUNT: 8,
  TRANSITION_DURATION_MS: 300,
  MAX_SCORE_STAVES: 8,
  INITIAL_TEMPO: 120,
} as const;

const ARIA_LABELS = {
  WIZARD_CONTAINER: "Musical notation wizard",
  STEP_NAVIGATION: "Navigate wizard steps",
  COMPLETE_BUTTON: "Complete wizard and generate score",
} as const;

// ❌ INCORRECT
const stepCount = 8; // Should be constant in caps
const MAX_STAVES = 8; // Unclear which part is abbreviation
```

---

## 4. File Organization and Imports

### Directory Structure

```
src/components/wizard/
├── Wizard.tsx                 # Main container (exports Wizard)
├── WizardStep.tsx             # Base step component
├── steps/                     # Step-specific implementations
│   ├── InstrumentStep.tsx
│   ├── ConfigurationStep.tsx
│   └── PreviewStep.tsx
├── hooks/                     # Custom hooks
│   ├── useWizardNavigation.ts
│   └── useWizardState.ts
├── types/                     # Type definitions
│   ├── wizard.ts
│   └── index.ts               # Export all types
├── utils/                     # Utility functions
│   ├── validation.ts
│   ├── stateManagement.ts
│   └── constants.ts
├── styles/                    # Component styles
│   └── wizard.css             # If Tailwind insufficient
└── __tests__/                 # All tests (co-located acceptable too)
    ├── Wizard.test.tsx
    ├── integration.test.tsx
    └── hooks.test.ts
```

### Import Organization

Group imports in this order:

1. React/framework imports
2. External library imports
3. Internal component imports
4. Internal hook imports
5. Internal type imports
6. Internal utility imports
7. Style imports (if any)

```typescript
// ✅ CORRECT
import * as React from "react";
import { FC, ReactNode } from "react";

import clsx from "clsx";
import { cn } from "@/lib/utils";

import { WizardStep } from "./WizardStep";
import { StepNavigation } from "./StepNavigation";

import { useWizardState } from "./hooks/useWizardState";
import { useStepValidation } from "./hooks/useStepValidation";

import type { WizardProps, StepData } from "./types";

import { WIZARD_CONFIG, validateStep } from "./utils/validation";
import { calculateProgress } from "./utils/stateManagement";

import "./styles/wizard.css";
```

### Path Aliases

Always use path aliases for imports:

```typescript
// ✅ CORRECT
import { Button } from "@/components/ui/button";
import type { User } from "@/types/auth";

// ❌ INCORRECT
import { Button } from "../../ui/button";
import type { User } from "../../../types/auth";
```

---

## 5. Comment and Documentation Requirements

### JSDoc for Components

Every exported component must have a JSDoc comment:

```typescript
/**
 * WizardStep provides a single step within the wizard workflow.
 * Manages rendering of step content, input validation, and navigation state.
 * Supports complex async operations and error handling.
 *
 * @component
 * @example
 * ```tsx
 * <WizardStep
 *   stepNumber={1}
 *   title="Choose Instruments"
 *   onNext={handleNextStep}
 *   isActive={currentStep === 1}
 * />
 * ```
 *
 * @param {WizardStepProps} props - Component props
 * @returns {ReactElement | null} Rendered step or null if inactive
 *
 * @accessibility
 * - Implements keyboard navigation (Tab, Enter, Escape)
 * - Proper ARIA labels for all interactive elements
 * - Focus management for step transitions
 */
export const WizardStep: FC<WizardStepProps> = (props) => {
  // Implementation
};
```

### Function Documentation

Document all exported functions:

```typescript
/**
 * Validates wizard step data against defined schema.
 * Returns detailed error information for failed validations.
 *
 * @param {StepData} data - Data to validate
 * @param {number} stepNumber - Current step number for context-specific rules
 * @returns {ValidationResult} Validation result with errors array if invalid
 *
 * @throws {Error} If stepNumber is invalid
 *
 * @example
 * ```ts
 * const result = validateStepData(data, 1);
 * if (!result.isValid) {
 *   console.error(result.errors);
 * }
 * ```
 */
export const validateStepData = (
  data: StepData,
  stepNumber: number
): ValidationResult => {
  // Implementation
};
```

### Inline Comments

Use inline comments for non-obvious logic:

```typescript
// ✅ CORRECT - Explains why
React.useEffect(() => {
  // Reset validation errors when step changes
  // to prevent stale error messages
  setErrors([]);
}, [stepNumber]);

// ❌ INCORRECT - Explains what (code already shows)
React.useEffect(() => {
  // Set errors to empty array
  setErrors([]);
}, [stepNumber]);
```

### Type Definitions

Document complex types:

```typescript
/**
 * Configuration for a wizard step.
 *
 * @property {string} id - Unique identifier
 * @property {string} title - Displayed title
 * @property {StepValidator} validate - Validation function
 * @property {number} estimatedTime - Seconds to complete
 */
interface StepConfig {
  id: string;
  title: string;
  validate: StepValidator;
  estimatedTime: number;
}

/**
 * Validation function type.
 * Returns true if data is valid, error message if invalid.
 */
type StepValidator = (data: unknown) => true | string;
```

---

## 6. Review Checklist

Use this checklist for all code reviews. All items must pass before merge.

### Pre-Commit (Automatic via Lint)

- [ ] No ESLint warnings or errors
- [ ] TypeScript compilation passes (`npm run build`)
- [ ] No `@ts-ignore` comments without justification
- [ ] No `console.log`, `console.error` in production code
- [ ] No unused imports or variables

### Code Quality

- [ ] Component follows functional component pattern
- [ ] Props are properly typed with interface
- [ ] State management is minimal and well-organized
- [ ] No prop drilling (use context/custom hooks for deep nesting)
- [ ] Naming follows conventions (components, functions, constants)
- [ ] JSDoc comments present for exported components/functions
- [ ] Complex logic explained with inline comments

### Functionality

- [ ] Feature works as specified
- [ ] All edge cases handled
- [ ] Error handling present for async operations
- [ ] Loading states properly managed
- [ ] User feedback (toast, loading indicator) appropriate

### Testing

- [ ] Unit tests present (>85% coverage for this component)
- [ ] Integration tests for component interactions
- [ ] Edge cases tested
- [ ] Error scenarios tested
- [ ] All tests passing locally

### Performance

- [ ] No unnecessary re-renders (check with React DevTools)
- [ ] Memoization applied where needed (`useMemo`, `useCallback`)
- [ ] Large lists use virtualization if applicable
- [ ] No memory leaks (proper cleanup in `useEffect`)
- [ ] Meets performance budget (see section 7)

### Accessibility

- [ ] Keyboard navigation works (Tab, Enter, Escape, Arrow keys)
- [ ] Screen reader friendly (semantic HTML, ARIA labels)
- [ ] Focus indicators visible and clear
- [ ] Color contrast meets WCAG AA standard
- [ ] Form labels properly associated with inputs

### Security

- [ ] No hardcoded secrets or API keys
- [ ] User input properly validated and sanitized
- [ ] XSS protection (no `dangerouslySetInnerHTML`)
- [ ] CSRF protection verified
- [ ] No information disclosure in error messages

### Documentation

- [ ] Code is self-documenting with clear naming
- [ ] Complex algorithms explained
- [ ] API contract clear (props, return types)
- [ ] README updated if needed
- [ ] CHANGELOG entry if applicable

### Git Hygiene

- [ ] Commits are atomic and well-described
- [ ] No merge conflicts
- [ ] Branch up-to-date with main
- [ ] No accidental commits (node_modules, .env, etc.)

---

## 7. Performance Budgets

All wizard components must meet these performance requirements.

### Component Load Performance

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| Initial Render | <50ms | React DevTools Profiler |
| Style Calc | <30ms | Chrome DevTools Rendering tab |
| Paint | <50ms | Chrome DevTools Performance tab |
| **Total Load** | **<2000ms** | Lighthouse audits on Core Web Vitals |

### Runtime Performance

| Metric | Target | Context |
|--------|--------|---------|
| Step Transition | <100ms | CSS animation + state update |
| Form Input Response | <50ms | Keystroke to UI update |
| Score Rendering | <500ms | 8 staves at full complexity |
| Audio Start Latency | <200ms | From playback button to sound |

### Memory

| Metric | Target | Context |
|--------|--------|---------|
| Component Memory | <5MB | Single step component |
| Total Wizard | <25MB | Full wizard with all steps loaded |
| Memory Leak Check | Pass | No leaks after 100 step cycles |

### Bundle Size

| Item | Target |
|------|--------|
| Wizard Component | <50KB (gzipped) |
| Steps Combined | <100KB (gzipped) |
| Total JS Impact | <150KB (gzipped) |

### Performance Testing

```typescript
// Example performance test
import { render } from "@testing-library/react";
import { performance } from "perf_hooks";

describe("WizardStep Performance", () => {
  it("should render in less than 50ms", () => {
    const start = performance.now();
    render(<WizardStep {...defaultProps} />);
    const end = performance.now();

    expect(end - start).toBeLessThan(50);
  });

  it("should not cause memory leaks", () => {
    const { rerender, unmount } = render(
      <WizardStep {...defaultProps} />
    );

    // Simulate multiple step changes
    for (let i = 0; i < 100; i++) {
      rerender(<WizardStep {...defaultProps} stepNumber={i} />);
    }

    // Memory should be released after unmount
    unmount();
    // Monitor via Chrome DevTools
  });
});
```

---

## 8. Accessibility Requirements

### Keyboard Navigation

All wizard components must support keyboard-only interaction:

- **Tab**: Move focus to next interactive element
- **Shift+Tab**: Move focus to previous interactive element
- **Enter**: Activate button or submit form
- **Space**: Toggle checkbox/radio, activate button
- **Escape**: Close modal or cancel operation
- **Arrow Keys**: Navigate within composite widgets (tabs, lists)

```typescript
// Example: Keyboard handling
const handleKeyDown = (event: React.KeyboardEvent): void => {
  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      event.preventDefault();
      moveToNextStep();
      break;
    case "ArrowLeft":
    case "ArrowUp":
      event.preventDefault();
      moveToPreviousStep();
      break;
    case "Escape":
      event.preventDefault();
      handleCancel();
      break;
  }
};
```

### ARIA Labels

Proper ARIA labels for all interactive elements:

```typescript
<button
  aria-label="Next step: Configuration"
  aria-describedby="step-help"
  onClick={handleNext}
>
  Next
</button>

<div id="step-help" className="sr-only">
  Configure your score settings
</div>
```

### Focus Management

- **Initial Focus**: First interactive element in wizard
- **Trap Focus**: Within modal if applicable
- **Restore Focus**: Back to trigger element on close
- **Visible Indicators**: Clear focus ring on all focusable elements

```typescript
import { useEffect, useRef } from "react";

const useAutoFocus = (): React.RefObject<HTMLDivElement> => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const firstFocusable = containerRef.current?.querySelector(
      "button, input, [tabindex]:not([tabindex='-1'])"
    ) as HTMLElement | null;

    firstFocusable?.focus();
  }, []);

  return containerRef;
};
```

### Color Contrast

All text must meet WCAG AA standards (4.5:1 for normal text):

- Use Webaim Contrast Checker: https://webaim.org/resources/contrastchecker/
- Test with Chrome DevTools Accessibility Audit
- Never rely on color alone to convey information

```css
/* ✅ GOOD - 4.5:1 contrast */
.wizard-label {
  color: #1a1a1a; /* ~95% Black */
  background-color: #ffffff;
}

/* ❌ BAD - Insufficient contrast */
.wizard-label {
  color: #aaaaaa; /* ~41% Gray */
  background-color: #ffffff;
}
```

### Semantic HTML

Use semantic elements for proper structure:

```typescript
// ✅ CORRECT
<section aria-labelledby="step-title">
  <h2 id="step-title">Step 1: Instruments</h2>
  <form onSubmit={handleSubmit}>
    <label htmlFor="instrument-select">Choose Instrument:</label>
    <select id="instrument-select" name="instrument">
      {/* options */}
    </select>
  </form>
</section>

// ❌ INCORRECT
<div>
  <div>Step 1: Instruments</div>
  <div>
    <input placeholder="Choose Instrument" />
  </div>
</div>
```

### Screen Reader Testing

- Test with NVDA (Windows) or VoiceOver (macOS)
- Verify proper element announcements
- Check form field labels associated correctly
- Test error messages are announced

---

## 9. Quality Gates

### Pre-Commit Gate

```bash
# Automatically run before commit
npm run lint        # Must pass
npm run build       # TypeScript must compile
```

### Pre-PR Gate

Before creating pull request, verify locally:

```bash
# Run all checks
npm run lint        # ESLint check
npm run test        # Unit tests (>85% coverage)
npm run test:e2e    # E2E tests
npm run build       # TypeScript compilation
```

### Pre-Merge Gate

Merge blocked until:

- [ ] All CI checks pass
- [ ] Test coverage >85% for new code
- [ ] At least one code review approval
- [ ] No breaking changes to public API
- [ ] Performance benchmarks within budget
- [ ] Accessibility audit passes

### Automated Checks

```yaml
# .github/workflows/quality-checks.yml (if using GH Actions)
name: Quality Checks
on: [pull_request]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run lint
      - run: npm run build

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run test -- --coverage
      - uses: codecov/codecov-action@v3

  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run test:a11y
```

---

## 10. Test Coverage Requirements

### Minimum Coverage Thresholds

| Type | Minimum Coverage |
|------|------------------|
| Statements | 85% |
| Branches | 80% |
| Functions | 85% |
| Lines | 85% |

### Test Categories

#### Unit Tests (70% of tests)

```typescript
describe("useWizardNavigation", () => {
  it("should return correct step count", () => {
    const { result } = renderHook(() => useWizardNavigation(8));
    expect(result.current.totalSteps).toBe(8);
  });

  it("should not allow navigation before first step", () => {
    const { result } = renderHook(() => useWizardNavigation(8));
    expect(result.current.canGoPrevious()).toBe(false);
  });

  it("should handle step transitions correctly", () => {
    const { result } = renderHook(() => useWizardNavigation(8));
    act(() => {
      result.current.goNext();
    });
    expect(result.current.currentStep).toBe(2);
  });
});
```

#### Integration Tests (25% of tests)

```typescript
describe("Wizard Integration", () => {
  it("should navigate through all steps", async () => {
    const { getByText, getByRole } = render(
      <Wizard initialStep={1} onComplete={onComplete} />
    );

    // Step 1
    expect(getByText("Choose Instruments")).toBeInTheDocument();
    await userEvent.click(getByText("Next"));

    // Step 2
    expect(getByText("Configure Settings")).toBeInTheDocument();
    await userEvent.click(getByText("Next"));

    // Complete
    expect(onComplete).toHaveBeenCalled();
  });
});
```

#### E2E Tests (5% of tests)

```typescript
// tests/wizard.spec.ts (Playwright)
test("should complete wizard workflow", async ({ page }) => {
  await page.goto("/wizard");

  // Fill in step 1
  await page.selectOption('select[name="instrument"]', "violin");
  await page.click('button:has-text("Next")');

  // Fill in step 2
  await page.fill('input[name="tempo"]', "120");
  await page.click('button:has-text("Complete")');

  // Verify completion
  await expect(page).toHaveURL("/wizard/result");
});
```

---

## 11. Code Review Process

### Review Workflow

1. **Author**: Create feature branch and PR with description
2. **CI**: Automated checks run (lint, test, build)
3. **Reviewer**: Manual code review using checklist (section 6)
4. **Discussion**: Q&A, changes requested, or approval
5. **Author**: Address feedback and push updates
6. **Approval**: Reviewer approves changes
7. **Merge**: Squash commits and merge to main

### Review Responsibilities

**Code Author**:

- Provide clear PR description
- Keep PR focused (one feature per PR)
- Respond promptly to feedback
- Request re-review after changes

**Code Reviewer**:

- Review within 24 hours
- Use review checklist completely
- Provide constructive feedback
- Approve or request changes clearly

### Review Comment Standards

```typescript
// ✅ GOOD REVIEW COMMENT
// This component re-renders on every keystroke because
// the `handleChange` function is created fresh each render.
// Wrap with useCallback to memoize:
//
// const handleChange = useCallback((e) => {
//   setState(e.target.value);
// }, []);

// ❌ BAD REVIEW COMMENT
// This is inefficient

// ✅ GOOD SUGGESTION
// Consider using `useReducer` instead of multiple `useState` calls
// to consolidate state logic. Here's an example:
// https://react.dev/learn/extracting-state-logic-into-a-reducer

// ❌ BAD SUGGESTION
// Use useReducer
```

---

## 12. Performance Monitoring

### Measurement Tools

1. **React DevTools Profiler**
   - Measure component render times
   - Identify unnecessary renders
   - Track component lifecycle

2. **Chrome DevTools**
   - Performance timeline
   - Network waterfall
   - Memory profiling

3. **Lighthouse**
   - Core Web Vitals
   - Performance score
   - Best practices

4. **Web Vitals Library**
   ```typescript
   import { getCLS, getFID, getFCP, getLCP, getTTFB } from "web-vitals";

   getCLS(console.log);
   getFID(console.log);
   getFCP(console.log);
   getLCP(console.log);
   getTTFB(console.log);
   ```

### Continuous Monitoring

```typescript
// Performance budget check in tests
test("component renders within budget", () => {
  const start = performance.now();
  render(<Wizard />);
  const duration = performance.now() - start;

  expect(duration).toBeLessThan(2000); // 2 second budget
});
```

---

## 13. Accessibility Testing

### Manual Testing Checklist

- [ ] Tab through entire interface - all interactive elements reachable
- [ ] Shift+Tab works to go backwards
- [ ] Enter/Space activate buttons appropriately
- [ ] Escape closes modals
- [ ] Focus indicator always visible
- [ ] Focus order follows visual order
- [ ] Screen reader announces all content correctly
- [ ] Color isn't only way to convey information
- [ ] Sufficient color contrast throughout

### Automated Accessibility Testing

```typescript
import { axe } from "jest-axe";

test("should not have accessibility violations", async () => {
  const { container } = render(<Wizard />);
  const results = await axe(container);

  expect(results).toHaveNoViolations();
});
```

### Tools

- **axe DevTools**: Browser extension for accessibility testing
- **WAVE**: https://wave.webaim.org/
- **Lighthouse Audit**: Chrome DevTools > Lighthouse > Accessibility
- **Screen Readers**:
  - NVDA (Windows): https://www.nvaccess.org/
  - JAWS (Windows): https://www.freedomscientific.com/
  - VoiceOver (macOS): Built-in, Cmd+F5

---

## 14. Enforcement

### Automated Enforcement

All requirements enforced through:

1. **ESLint**: Style and best practices
2. **TypeScript Compiler**: Type safety
3. **Vitest**: Unit test coverage
4. **Playwright**: E2E tests
5. **GitHub Actions**: CI/CD pipeline

### Manual Enforcement

Code reviews verify:

- Design pattern adherence
- Performance targets met
- Accessibility requirements satisfied
- Documentation complete

### Penalties for Non-Compliance

| Violation | Action |
|-----------|--------|
| ESLint errors | PR blocked until fixed |
| Coverage <85% | PR blocked until tests added |
| Failed accessibility test | PR blocked until fixed |
| TypeScript errors | Cannot merge |
| Missing JSDoc | Request changes in review |

---

## 15. Documentation Updates

When standards change, update:

1. This document (`docs/standards/wizard_quality_standards.md`)
2. Code examples to match new standards
3. Review checklist template
4. CI/CD configuration
5. Team Slack channel/docs

### Versioning

- Version number: MAJOR.MINOR
- MAJOR: Breaking changes (e.g., new required pattern)
- MINOR: Additions (e.g., new performance budget)

Current version: **1.0** (2026-02-04)

---

## References

- [React Best Practices](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [MDN Web Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Vitals](https://web.dev/vitals/)
- [Testing Library](https://testing-library.com/)
- [Playwright Documentation](https://playwright.dev/)

---

## Contacts

- **Quality Lead**: Code Review Team
- **Accessibility Review**: Accessibility Specialist
- **Performance Review**: Performance Team
- **Questions**: Create issue or discussion in repository
