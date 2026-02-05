# Wizard Development Quick Reference

One-page reference guide for wizard component development. See full standards in `wizard_quality_standards.md`.

---

## Project Setup

```bash
cd /Users/jim/Documents/NPM_Music_Conductor_App

# Install dependencies
npm install

# Run development server
npm run dev

# Build and check for issues
npm run lint      # ESLint
npm run build     # TypeScript
npm run test      # Unit tests
npm run test:e2e  # E2E tests
```

---

## File Structure

```
src/components/wizard/
├── Wizard.tsx                 # Main component
├── WizardStep.tsx             # Base step
├── steps/                     # Step implementations
│   ├── InstrumentStep.tsx
│   ├── ConfigurationStep.tsx
│   └── PreviewStep.tsx
├── hooks/                     # Custom hooks
│   ├── useWizardNavigation.ts
│   └── useWizardState.ts
├── types/                     # Type definitions
│   └── wizard.ts
├── utils/                     # Utilities
│   ├── validation.ts
│   └── constants.ts
└── __tests__/                 # All tests
    └── Wizard.test.tsx
```

---

## Quick Code Templates

### Functional Component

```typescript
import * as React from "react";
import type { FC } from "react";

interface YourComponentProps {
  /** Description of prop */
  prop1: string;
  /** Optional prop with default */
  prop2?: number;
  /** Callback prop */
  onAction: (data: any) => Promise<void>;
}

/**
 * YourComponent does something.
 * More detailed description here.
 *
 * @example
 * ```tsx
 * <YourComponent prop1="value" onAction={handleAction} />
 * ```
 */
const YourComponent: FC<YourComponentProps> = ({
  prop1,
  prop2 = 0,
  onAction,
}) => {
  const [state, setState] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Cleanup function
    return () => {
      // Cleanup code
    };
  }, [prop1]); // Dependencies

  return <div>{/* content */}</div>;
};

YourComponent.displayName = "YourComponent";

export { YourComponent };
export type { YourComponentProps };
```

### Custom Hook

```typescript
import { useCallback, useEffect, useState } from "react";

interface UseCustomHookReturn {
  data: string | null;
  loading: boolean;
  error: string | null;
  retry: () => Promise<void>;
}

/**
 * useCustomHook does something.
 * @param param - Parameter description
 * @returns Hook return value
 */
function useCustomHook(param: string): UseCustomHookReturn {
  const [data, setData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const retry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch logic
      setData("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [param]);

  useEffect(() => {
    void retry();
  }, [param, retry]);

  return { data, loading, error, retry };
}

export { useCustomHook };
export type { UseCustomHookReturn };
```

### Type Definition

```typescript
/**
 * Configuration for wizard steps.
 * @property id - Unique identifier
 * @property title - Display title
 * @property validate - Validation function
 */
interface StepConfig {
  id: string;
  title: string;
  validate: (data: unknown) => boolean;
}

/** Validation result with error details */
type ValidationResult = {
  isValid: boolean;
  errors: string[];
};

/** Step data passed through wizard */
type StepData = Record<string, unknown>;

export type { StepConfig, ValidationResult, StepData };
```

---

## Naming Conventions

| Item | Pattern | Example |
|------|---------|---------|
| Components | PascalCase | `WizardStep` |
| Props Interface | `{Component}Props` | `WizardStepProps` |
| Files | PascalCase.tsx | `WizardStep.tsx` |
| Functions | camelCase | `validateStep` |
| Hooks | `use{Hook}` | `useWizardNavigation` |
| Constants | UPPER_SNAKE_CASE | `MAX_STEPS` |
| Event Handlers | `handle{Action}` | `handleNextStep` |
| Callbacks | `on{Action}` | `onNextStep` |

---

## Import/Export Pattern

```typescript
// ✅ Component file: src/components/wizard/MyComponent.tsx
import * as React from "react";
import { cn } from "@/lib/utils";

interface MyComponentProps {
  /* ... */
}

const MyComponent: React.FC<MyComponentProps> = (props) => {
  /* ... */
};

MyComponent.displayName = "MyComponent";

export { MyComponent };
export type { MyComponentProps };

// ✅ Consumer: src/app/wizard/page.tsx
import { MyComponent } from "@/components/wizard/MyComponent";
import type { MyComponentProps } from "@/components/wizard/MyComponent";
```

---

## Performance Tips

| Problem | Solution |
|---------|----------|
| Excessive re-renders | Use `useMemo` / `useCallback` |
| Large lists | Use virtualization (react-window) |
| Slow computations | Move to `useEffect` / web worker |
| Memory leaks | Clean up timers/listeners in `useEffect` return |
| Prop drilling | Use context or custom hooks |

```typescript
// ✅ Memoize expensive computation
const memoizedValue = React.useMemo(() => {
  return complexCalculation(dependency);
}, [dependency]);

// ✅ Memoize callback
const memoizedCallback = React.useCallback(() => {
  onAction(data);
}, [data]);

// ✅ Clean up side effects
React.useEffect(() => {
  const timer = setTimeout(() => doSomething(), 1000);
  return () => clearTimeout(timer); // Cleanup!
}, []);
```

---

## Accessibility Checklist

- [ ] Keyboard navigation: Tab, Shift+Tab, Enter, Escape
- [ ] Focus visible: Clear visual indicator on all focusable elements
- [ ] ARIA labels: `aria-label`, `aria-describedby` for complex elements
- [ ] Semantic HTML: `<button>`, `<form>`, `<input>` instead of `<div>`
- [ ] Form labels: `<label htmlFor="id">` properly associated
- [ ] Color contrast: Text 4.5:1 ratio (WCAG AA)
- [ ] Screen reader tested: With VoiceOver or NVDA

```typescript
// ✅ Accessible button
<button
  aria-label="Next step: Configuration"
  aria-describedby="step-help"
  className="focus:ring-2 focus:ring-offset-2"
  onClick={handleNext}
>
  Next
</button>
<div id="step-help" className="sr-only">
  Configure your score settings
</div>

// ❌ Not accessible
<div onClick={handleNext} className="cursor-pointer">
  Next
</div>
```

---

## Testing Quick Template

```typescript
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, describe, it } from "vitest";

describe("MyComponent", () => {
  it("should render with correct content", () => {
    render(<MyComponent prop1="test" />);
    expect(screen.getByText("test")).toBeInTheDocument();
  });

  it("should handle click event", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<MyComponent onAction={handleClick} />);
    await user.click(screen.getByRole("button"));

    expect(handleClick).toHaveBeenCalled();
  });

  it("should show loading state", async () => {
    render(<MyComponent isLoading={true} />);
    expect(screen.getByRole("status")).toHaveAttribute(
      "aria-label",
      "Loading..."
    );
  });

  it("should handle async operation", async () => {
    const user = userEvent.setup();
    render(<MyComponent onFetch={async () => "data"} />);

    await user.click(screen.getByRole("button"));
    await waitFor(() => {
      expect(screen.getByText("data")).toBeInTheDocument();
    });
  });
});
```

---

## Performance Budgets

| Target | Budget | How to Measure |
|--------|--------|-----------------|
| Component Load | <50ms | React DevTools Profiler |
| Step Transition | <100ms | Chrome DevTools Performance |
| Score Rendering | <500ms | Performance Monitor |
| Audio Latency | <200ms | Browser DevTools |
| Bundle Size | <50KB | `npm run build` output |

---

## Code Review Before Merge

```bash
# Pre-commit (automatic)
npm run lint        # ✅ Must pass
npm run build       # ✅ Must pass (TypeScript)

# Before PR
npm run test        # ✅ >85% coverage required
npm run test:e2e    # ✅ Critical flows pass

# Checklist (manual review)
# See: REVIEW_CHECKLIST_TEMPLATE.md
```

---

## Common Patterns

### Props with Defaults

```typescript
interface ComponentProps {
  required: string;
  optional?: number;
  withDefault?: boolean;
}

const MyComponent: FC<ComponentProps> = ({
  required,
  optional = 10,
  withDefault = false,
}) => {
  /* ... */
};
```

### Conditional Rendering

```typescript
// ✅ GOOD: Early return
if (!isVisible) {
  return null;
}

return <div>{/* content */}</div>;

// ✅ GOOD: Ternary for small content
{isActive ? <ActiveState /> : <InactiveState />}

// ❌ BAD: Operator abuse
{isActive && isLoading && !isError ? <Content /> : null}
```

### Error Handling

```typescript
const handleAsyncAction = async (): Promise<void> => {
  try {
    setError(null);
    setLoading(true);
    const result = await apiCall();
    setData(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    setError(message);
  } finally {
    setLoading(false);
  }
};
```

### Type-Safe State

```typescript
type WizardState = "idle" | "loading" | "success" | "error";

interface State {
  status: WizardState;
  data?: string;
  error?: string;
}

const [state, setState] = React.useState<State>({ status: "idle" });

// Type-safe state transitions
setState({
  status: "success",
  data: "result",
  // ✅ TS error if missing required fields for this state
});
```

---

## Useful Links

- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **React Docs**: https://react.dev/
- **Testing Library**: https://testing-library.com/
- **Tailwind CSS**: https://tailwindcss.com/
- **Web Accessibility**: https://developer.mozilla.org/en-US/docs/Web/Accessibility
- **WCAG Guidelines**: https://www.w3.org/WAI/WCAG21/quickref/

---

## Common Commands

```bash
# Development
npm run dev              # Start dev server

# Building
npm run build            # Build for production
npm run lint             # Run ESLint
npm run lint --fix       # Auto-fix ESLint issues

# Testing
npm run test             # Run all tests
npm run test --watch     # Watch mode
npm run test --ui        # UI mode
npm run test:e2e         # E2E tests

# Git workflow
git checkout -b feat/wizard-step-1    # Create feature branch
git add .
git commit -m "feat: add wizard step 1"
git push origin feat/wizard-step-1
# Create PR on GitHub
```

---

## Pro Tips

1. **Use React DevTools**: Inspect component tree and track re-renders
2. **Enable TypeScript Strict Mode**: Catch errors early
3. **Write tests first**: Test-driven development
4. **Measure before optimizing**: Use profiling tools
5. **Mobile-first CSS**: Develop for mobile first
6. **Accessible by default**: Don't bolt on a11y later
7. **Document as you code**: JSDoc while fresh
8. **Review your own code**: First PR review should be self-review
9. **Small commits**: Easier to review and revert if needed
10. **Ask questions**: Review comments are learning opportunities

---

## Getting Help

- Check `wizard_quality_standards.md` for detailed requirements
- See `REVIEW_CHECKLIST_TEMPLATE.md` for review process
- File an issue for blockers or clarifications
- Ask in team Slack channel for quick questions
- Reference official documentation

---

## Red Flags (Fix Before Review)

- ❌ TypeScript errors (`npm run build` fails)
- ❌ ESLint errors (`npm run lint` fails)
- ❌ Tests failing or coverage <85%
- ❌ `any` types without justification
- ❌ `console.log` in production code
- ❌ No JSDoc for exported functions
- ❌ Inaccessible components (keyboard, screen reader)
- ❌ Memory leaks or performance regressions
- ❌ Breaking existing tests
- ❌ No tests for new functionality

---

**Version**: 1.0
**Last Updated**: 2026-02-04
**Maintainer**: Code Quality Team
