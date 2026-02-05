# Wizard Quality Standards Program

Complete code quality standards and review processes for wizard implementation in the MPN Conductor application.

---

## What is This?

This folder contains comprehensive standards for developing and reviewing wizard components. It establishes consistent quality expectations across:

- TypeScript and React code patterns
- Performance requirements and budgets
- Accessibility standards and testing
- Security best practices
- Testing coverage requirements
- Code review processes and checklists

---

## Documents

| Document | Purpose | Audience | Read Time |
|----------|---------|----------|-----------|
| **[INDEX.md](INDEX.md)** | Navigation and overview | Everyone | 10 min |
| **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** | One-page dev guide | Developers | 5 min |
| **[wizard_quality_standards.md](wizard_quality_standards.md)** | Complete standards (500+ lines) | Reference | 30 min |
| **[REVIEW_CHECKLIST_TEMPLATE.md](REVIEW_CHECKLIST_TEMPLATE.md)** | For every PR review | Code Reviewers | 15 min |
| **[AGENT_REVIEW_GUIDE.md](AGENT_REVIEW_GUIDE.md)** | AI agent review guidance | Code Review Agents | 20 min |
| **[README.md](README.md)** | This file | Everyone | 5 min |

---

## Quick Start

### For Developers

1. **First time?** Read [QUICK_REFERENCE.md](QUICK_REFERENCE.md) (5 min)
2. **Create component** using templates provided
3. **Before PR**, verify:
   - `npm run lint` passes
   - `npm run build` passes
   - `npm run test` passes with >85% coverage
4. **Create PR** with clear description

### For Code Reviewers

1. **Use** [REVIEW_CHECKLIST_TEMPLATE.md](REVIEW_CHECKLIST_TEMPLATE.md)
2. **Reference** [wizard_quality_standards.md](wizard_quality_standards.md) for details
3. **Follow** systematic review process
4. **Provide** constructive feedback

### For AI Agents

1. **Read** [AGENT_REVIEW_GUIDE.md](AGENT_REVIEW_GUIDE.md)
2. **Follow** step-by-step review process
3. **Use** provided templates and checklists
4. **Run** automated verification commands
5. **Document** findings systematically

---

## Key Standards

### Code Quality

- ✅ TypeScript strict mode required
- ✅ Functional components only (React)
- ✅ Proper naming conventions throughout
- ✅ JSDoc for all exports
- ✅ No `any` types without justification

### Performance

- ✅ Initial load: <2 seconds
- ✅ Step transition: <100ms
- ✅ Score rendering: <500ms
- ✅ Component: <50KB gzipped

### Accessibility

- ✅ Full keyboard navigation
- ✅ ARIA labels and semantic HTML
- ✅ Focus management and indicators
- ✅ 4.5:1 color contrast (WCAG AA)
- ✅ Screen reader compatible

### Testing

- ✅ >85% test coverage required
- ✅ Unit, integration, and E2E tests
- ✅ Error scenarios tested
- ✅ Edge cases covered

### Security

- ✅ Input validation
- ✅ No XSS vulnerabilities
- ✅ No hardcoded secrets
- ✅ Generic error messages

---

## Quality Gates

### Automated (Blocks Merge)

```
✓ npm run lint        # Zero errors
✓ npm run build       # TypeScript compiles
✓ npm run test        # >85% coverage
✓ npm run test:e2e    # All pass
```

### Manual (Code Review)

```
✓ Code patterns reviewed
✓ Performance verified
✓ Accessibility tested
✓ Documentation checked
✓ Security verified
✓ At least 1 approval
```

---

## File Organization

```
src/components/wizard/
├── Wizard.tsx                 # Main component
├── WizardStep.tsx             # Base step
├── steps/                     # Step implementations
│   ├── Step1.tsx
│   ├── Step2.tsx
│   └── __tests__/
├── hooks/                     # Custom hooks
│   ├── useWizardNavigation.ts
│   └── __tests__/
├── types/                     # Type definitions
│   └── wizard.ts
├── utils/                     # Utilities
│   ├── validation.ts
│   ├── constants.ts
│   └── __tests__/
└── __tests__/                 # Component tests
    └── Wizard.test.tsx
```

---

## Naming Conventions

| Item | Pattern | Example |
|------|---------|---------|
| Components | `PascalCase` | `WizardStep` |
| Props Interface | `{Component}Props` | `WizardStepProps` |
| Functions | `camelCase` | `validateStep` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_STEPS` |
| Hooks | `use{HookName}` | `useWizardNavigation` |
| Handlers | `handle{Action}` | `handleNextStep` |
| Callbacks | `on{Action}` | `onNextStep` |

---

## Review Process

```
Author: Create feature branch
   ↓
Author: Implement component
   ↓
Author: Run `npm run lint && npm run build && npm run test`
   ↓
Author: Create PR with description
   ↓
CI: Automated checks run
   ↓
Reviewer: Use REVIEW_CHECKLIST_TEMPLATE.md
   ↓
Discussion: Address feedback
   ↓
Approval: All checks pass
   ↓
Merge: Squash commits to main
```

---

## Performance Budgets

| Target | Budget | Tool |
|--------|--------|------|
| Initial Load | <2s | Lighthouse |
| Step Transition | <100ms | DevTools Performance |
| Score Rendering | <500ms | DevTools Performance |
| Audio Latency | <200ms | Browser DevTools |
| Component Size | <50KB | npm run build |

---

## Accessibility Requirements

- **Keyboard**: Tab, Shift+Tab, Enter, Space, Escape, Arrow keys
- **Focus**: Visible indicators, proper tab order
- **ARIA**: Labels, descriptions, semantic HTML
- **Contrast**: 4.5:1 minimum (WCAG AA)
- **Screen Readers**: NVDA, JAWS, VoiceOver compatible

---

## Test Coverage

| Type | Minimum | Focus |
|------|---------|-------|
| Statements | 85% | Code execution coverage |
| Branches | 80% | Decision paths |
| Functions | 85% | Function execution |
| Lines | 85% | Line-by-line coverage |

---

## Common Commands

```bash
# Setup
npm install
npm run dev

# Code Quality
npm run lint              # ESLint
npm run build             # TypeScript
npm run lint --fix        # Auto-fix

# Testing
npm run test              # Run tests
npm run test --watch      # Watch mode
npm run test --coverage   # Coverage report
npm run test:e2e          # E2E tests

# Git
git checkout -b feat/wizard-step-1    # Feature branch
git add .
git commit -m "feat: add wizard step 1"
git push origin feat/wizard-step-1
```

---

## FAQ

**Q: What if my component fails TypeScript?**
A: Fix the errors. No `any` types without justification. See QUICK_REFERENCE.md.

**Q: My code passes tests but feels slow.**
A: Run React DevTools Profiler. See performance tips in QUICK_REFERENCE.md.

**Q: How do I make components accessible?**
A: Follow accessibility checklist in REVIEW_CHECKLIST_TEMPLATE.md. Test keyboard and screen reader.

**Q: What's the minimum test coverage?**
A: 85% on all metrics. Coverage <85% blocks PR merge.

**Q: Can I use class components?**
A: No. Only functional components with hooks. See React Patterns in standards.

**Q: Who reviews my code?**
A: Any team member familiar with these standards. Preferably someone who reviewed similar components.

---

## Key Contacts

- **Code Quality**: Code Review Team
- **Accessibility**: Accessibility Specialist
- **Performance**: Performance Team
- **Questions**: File GitHub issue or ask in team Slack

---

## Additional Resources

- [React Best Practices](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [MDN Web Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [WCAG Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Testing Library](https://testing-library.com/)
- [Playwright](https://playwright.dev/)

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-02-04 | Initial release |

---

## Checklist Before First PR

- [ ] Read QUICK_REFERENCE.md
- [ ] Installed dependencies (`npm install`)
- [ ] Created feature branch
- [ ] Wrote component following templates
- [ ] Added tests (>85% coverage)
- [ ] `npm run lint` passes
- [ ] `npm run build` passes
- [ ] `npm run test` passes
- [ ] Tested keyboard navigation
- [ ] Tested with screen reader
- [ ] Created PR with clear description
- [ ] Ready for review!

---

**Last Updated**: 2026-02-04
**Status**: Active
**Maintainer**: Code Quality Team
