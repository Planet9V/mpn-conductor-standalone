# Wizard Component Code Review Checklist Template

Use this template for every wizard component code review. Copy and paste into PR review comments.

**PR Title**: [Title]
**Author**: [Author]
**Review Date**: [Date]
**Reviewer**: [Name]

---

## Pre-Submission Verification

> Author: Complete before creating PR

- [ ] `npm run lint` passes without errors
- [ ] `npm run build` succeeds (TypeScript compiles)
- [ ] `npm run test` passes with >85% coverage
- [ ] `npm run test:e2e` passes (if applicable)
- [ ] No `@ts-ignore` comments without justification
- [ ] No `console.log`, `debugger`, or `console.error` statements
- [ ] No unused imports or variables
- [ ] Committed to feature branch (not main)
- [ ] Branch is up-to-date with main

---

## Code Quality Review

### TypeScript & Type Safety

- [ ] All props typed with interface
- [ ] All function parameters have type annotations
- [ ] All function return types explicitly declared
- [ ] No `any` types without `// @ts-ignore` comment
- [ ] Used discriminated unions for complex state
- [ ] Strict mode compliance verified

**Issues Found**:
```
[ None | Details of any TypeScript issues ]
```

### React Patterns

- [ ] Component is functional (no class components)
- [ ] Uses hooks correctly (at top level, not conditional)
- [ ] Forward refs used appropriately (if needed)
- [ ] Props properly grouped in interface
- [ ] Default props clearly defined
- [ ] No prop drilling (max nesting 3 levels)

**Issues Found**:
```
[ None | Details of any pattern issues ]
```

### Naming Conventions

- [ ] Component names are PascalCase
- [ ] Function names are camelCase
- [ ] Constants are UPPER_SNAKE_CASE
- [ ] File names match export (e.g., WizardStep.tsx)
- [ ] Props interface ends with `Props`
- [ ] Event handlers prefixed with `handle` or `on`
- [ ] Custom hooks prefixed with `use`
- [ ] Names are descriptive, not abbreviated

**Issues Found**:
```
[ None | Details of any naming issues ]
```

### File Organization

- [ ] Imports grouped correctly (React → external → internal → styles)
- [ ] Uses path aliases (@/) not relative imports
- [ ] Files in correct directory structure
- [ ] No circular dependencies
- [ ] Components in `components/wizard/`
- [ ] Hooks in `components/wizard/hooks/`
- [ ] Types in `components/wizard/types/`
- [ ] Utils in `components/wizard/utils/`

**Issues Found**:
```
[ None | Details of any organization issues ]
```

### Documentation

- [ ] Exported components have JSDoc comments
- [ ] Exported functions have JSDoc comments
- [ ] Complex logic has inline comments
- [ ] Type definitions documented (if needed)
- [ ] Examples provided in JSDoc
- [ ] Accessibility notes included

**Issues Found**:
```
[ None | Details of any documentation issues ]
```

---

## Functionality Review

### Core Functionality

- [ ] Feature works as specified in requirements
- [ ] All user stories completed
- [ ] Feature branches clean (no extra files)
- [ ] No debug code left in

**Issues Found**:
```
[ None | Details of any functional issues ]
```

### Error Handling

- [ ] Try-catch blocks used for async operations
- [ ] User-friendly error messages
- [ ] No error information leakage
- [ ] Errors logged appropriately for debugging
- [ ] Error recovery implemented where needed

**Issues Found**:
```
[ None | Details of any error handling issues ]
```

### State Management

- [ ] State consolidated properly (not too fragmented)
- [ ] Derived state used instead of redundant state
- [ ] State updates are immutable
- [ ] No direct mutations
- [ ] Dependency arrays in useEffect complete

**Issues Found**:
```
[ None | Details of any state management issues ]
```

### Async Operations

- [ ] Loading states managed
- [ ] Cancellation handled if needed
- [ ] Race conditions prevented
- [ ] Network errors handled
- [ ] No memory leaks from async operations

**Issues Found**:
```
[ None | Details of any async issues ]
```

---

## Testing Review

### Test Coverage

- [ ] Unit tests present for exported functions
- [ ] Component tests for rendering
- [ ] Integration tests for multi-component flows
- [ ] Edge cases tested
- [ ] Error scenarios tested
- [ ] Coverage report shows >85%

**Coverage Details**:
```
Statements: ___% Branches: ___% Functions: ___% Lines: ___%
```

### Test Quality

- [ ] Tests are clear and understandable
- [ ] Tests follow AAA pattern (Arrange, Act, Assert)
- [ ] No redundant tests
- [ ] No brittle tests (avoid testing implementation details)
- [ ] Tests are isolated (no test interdependencies)
- [ ] Mocks used appropriately

**Issues Found**:
```
[ None | Details of any test issues ]
```

### E2E Tests (if applicable)

- [ ] User workflows tested
- [ ] Multiple browsers tested (if applicable)
- [ ] Responsive design tested
- [ ] Cross-browser compatibility verified

**Issues Found**:
```
[ None | Details of any E2E issues ]
```

---

## Performance Review

### Render Performance

- [ ] Component renders in <50ms
- [ ] No unnecessary re-renders (verified with DevTools)
- [ ] Memoization applied where appropriate (useMemo, useCallback)
- [ ] Expensive computations are memoized

**DevTools Results**:
```
Initial Render: ___ms
Re-render on state change: ___ms
```

### Memory

- [ ] No memory leaks after 100 step cycles
- [ ] Large arrays don't cause memory bloat
- [ ] Event listeners properly cleaned up
- [ ] Timers/intervals properly cleaned up

**Memory Profile**:
```
Initial: ___MB
After 100 cycles: ___MB
After unmount: ___MB
```

### Large Data Handling

- [ ] Virtualization used for long lists (if applicable)
- [ ] Pagination used for data (if applicable)
- [ ] Lazy loading implemented (if needed)

**Issues Found**:
```
[ None | Details of any performance issues ]
```

### Performance Budgets

- [ ] Initial load: <2 seconds ✓
- [ ] Step transition: <100ms ✓
- [ ] Score rendering: <500ms ✓
- [ ] Audio latency: <200ms ✓
- [ ] Component bundle: <50KB (gzipped) ✓

---

## Accessibility Review

### Keyboard Navigation

- [ ] Tab moves focus logically
- [ ] Shift+Tab works backwards
- [ ] Enter/Space activate buttons
- [ ] Escape closes dialogs
- [ ] Arrow keys work in lists/tabs (if applicable)
- [ ] Keyboard focus trap in modal (if modal)

**Issues Found**:
```
[ None | Details of any keyboard issues ]
```

### ARIA & Semantic HTML

- [ ] Semantic HTML used (button, form, input, etc.)
- [ ] ARIA labels present for complex components
- [ ] aria-describedby used where needed
- [ ] aria-live used for dynamic content (if applicable)
- [ ] role attributes only when needed
- [ ] Form labels properly associated (htmlFor)

**Issues Found**:
```
[ None | Details of any ARIA issues ]
```

### Focus Management

- [ ] Initial focus set correctly
- [ ] Focus visible at all times
- [ ] Focus restored after dialog close
- [ ] Focus moves logically

**Issues Found**:
```
[ None | Details of any focus issues ]
```

### Visual Accessibility

- [ ] Color contrast ≥4.5:1 for text (WCAG AA)
- [ ] Color isn't only way to convey info
- [ ] Text is resizable
- [ ] Zoom to 200% works
- [ ] No flashing content (>3Hz)

**Issues Found**:
```
[ None | Details of any visual accessibility issues ]
```

### Assistive Technology

- [ ] Screen reader tested (NVDA/JAWS/VoiceOver)
- [ ] Content announced in correct order
- [ ] Hidden content properly marked (sr-only)
- [ ] Skip links present (if applicable)
- [ ] No repeated element IDs

**Issues Found**:
```
[ None | Details of any AT issues ]
```

---

## Security Review

### Input Validation

- [ ] User input is validated
- [ ] Invalid input rejected appropriately
- [ ] Error messages don't reveal sensitive info
- [ ] Type coercion handled

**Issues Found**:
```
[ None | Details of any input validation issues ]
```

### XSS Prevention

- [ ] No `dangerouslySetInnerHTML` used
- [ ] User content sanitized if displayed
- [ ] No eval() or similar
- [ ] Event handlers properly bound

**Issues Found**:
```
[ None | Details of any XSS issues ]
```

### Secrets & Credentials

- [ ] No hardcoded API keys
- [ ] No hardcoded passwords
- [ ] No private URLs exposed
- [ ] No internal IPs exposed
- [ ] .env file not committed

**Issues Found**:
```
[ None | Details of any secrets exposure ]
```

### Data Handling

- [ ] PII not logged
- [ ] Sensitive data not in localStorage (if applicable)
- [ ] CORS headers correct
- [ ] API calls secured (HTTPS only)

**Issues Found**:
```
[ None | Details of any data handling issues ]
```

---

## Design & UX Review

### UI Consistency

- [ ] Follows design system
- [ ] Uses defined color palette
- [ ] Typography consistent
- [ ] Spacing consistent (use Tailwind/design tokens)
- [ ] Button styles consistent
- [ ] Form elements consistent

**Issues Found**:
```
[ None | Details of any design inconsistencies ]
```

### User Experience

- [ ] Clear call-to-action
- [ ] Loading states visible
- [ ] Error states clear
- [ ] Success states clear
- [ ] Empty states handled
- [ ] Disabled states clear

**Issues Found**:
```
[ None | Details of any UX issues ]
```

### Responsive Design

- [ ] Mobile layout works (375px)
- [ ] Tablet layout works (768px)
- [ ] Desktop layout works (1440px)
- [ ] Touch targets ≥44x44px on mobile
- [ ] No horizontal scroll (except intentional)

**Tested Breakpoints**:
```
Mobile: ✓ Tablet: ✓ Desktop: ✓
```

---

## Git & Process Review

### Commits

- [ ] Commits are atomic (one feature per commit)
- [ ] Commit messages are clear and descriptive
- [ ] No merge commits (rebase instead)
- [ ] No accidental commits (node_modules, .env, etc.)

**Issues Found**:
```
[ None | Details of any commit issues ]
```

### Branch Management

- [ ] Branch name is descriptive (feat/wizard-step-1)
- [ ] Branch is up-to-date with main
- [ ] No conflicting changes
- [ ] Branch will be deleted after merge

**Issues Found**:
```
[ None | Details of any branch issues ]
```

### PR Description

- [ ] PR title is clear and descriptive
- [ ] Description explains "why" not just "what"
- [ ] Related issues linked
- [ ] Screenshots/videos included (if applicable)
- [ ] Testing instructions clear

**Issues Found**:
```
[ None | Details of any documentation issues ]
```

---

## Summary

### Decision

- [ ] **APPROVE** - All checks passed
- [ ] **APPROVE WITH MINOR COMMENTS** - Small issues, no blocking concerns
- [ ] **REQUEST CHANGES** - Issues that must be fixed
- [ ] **COMMENT** - Questions or suggestions (non-blocking)

### Critical Issues

```
[ None | List any blocking issues ]
```

### Major Issues

```
[ None | List major issues (nice to fix, not blocking) ]
```

### Minor Suggestions

```
[ None | List minor suggestions for future improvement ]
```

### Positive Feedback

```
[ Highlight what was done well ]
```

---

### Reviewer Sign-Off

**Reviewer**: [Name]
**Date**: [Date]
**Approval**: [ ] Approved

---

### Author Follow-Up

**Author**: Address feedback and request re-review

- [ ] All critical issues fixed
- [ ] Major issues addressed
- [ ] Re-review requested

**Follow-up Date**: [Date]

---

## Notes

- Use this checklist systematically for every review
- Adjust severity (critical/major/minor) based on impact
- Be constructive and specific in feedback
- Reference style guide when suggesting changes
- Provide examples or links to documentation
- Celebrate what's done well alongside critique
