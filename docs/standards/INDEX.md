# Wizard Development Standards - Index

Complete reference guide for wizard component development and code review processes.

---

## Quick Start for Developers

**Just starting?** Begin here:

1. Read **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - One-page essential guide
2. Set up using project setup instructions
3. Follow code templates and naming conventions
4. Before first PR, review [REVIEW_CHECKLIST_TEMPLATE.md](REVIEW_CHECKLIST_TEMPLATE.md)

**Time estimate**: 15 minutes to get up to speed

---

## Complete Standards Document

**[wizard_quality_standards.md](wizard_quality_standards.md)** - Comprehensive standards (500+ lines)

### Contents

| Section | Coverage |
|---------|----------|
| 1. TypeScript Strict Mode | Type safety requirements, no-any rule, examples |
| 2. React Component Patterns | Functional components, hooks, forwardRef usage |
| 3. Naming Conventions | Files, components, props, functions, constants |
| 4. File Organization | Directory structure, import order, path aliases |
| 5. Documentation | JSDoc requirements, inline comments, type docs |
| 6. Review Checklist | 100+ point checklist for code reviews |
| 7. Performance Budgets | Load time, runtime, memory, bundle size targets |
| 8. Accessibility | Keyboard nav, ARIA, focus management, contrast |
| 9. Quality Gates | Pre-commit, pre-PR, pre-merge automation |
| 10. Test Coverage | 85% minimum, unit/integration/E2E breakdown |
| 11. Code Review Process | Workflow, responsibilities, comment standards |
| 12. Performance Monitoring | Measurement tools, continuous monitoring |
| 13. Accessibility Testing | Manual and automated testing approaches |
| 14. Enforcement | How standards are enforced and penalties |
| 15. Documentation Updates | How to keep standards current |

### Quick Links to Sections

- **TypeScript**: Standards section 1, Quick Reference table
- **React Patterns**: Standards section 2, Quick Reference templates
- **Naming**: Standards section 3, Quick Reference table
- **Performance**: Standards section 7, Standards section 12
- **Accessibility**: Standards section 8, Standards section 13
- **Testing**: Standards section 10, Quick Reference test template
- **Review Process**: Standards section 11, Review Checklist Template
- **Quality Gates**: Standards section 9, Review Checklist

---

## Code Review Checklist Template

**[REVIEW_CHECKLIST_TEMPLATE.md](REVIEW_CHECKLIST_TEMPLATE.md)** - For every PR review

### Usage

1. Copy template into PR review comment
2. Work through each section systematically
3. Mark items as passed or note issues
4. Provide specific feedback with examples
5. Make final decision (approve/request changes)

### Sections

- Pre-Submission Verification (Author checklist)
- Code Quality Review (TS, React, naming, organization, docs)
- Functionality Review (core features, errors, state, async)
- Testing Review (coverage, quality, E2E)
- Performance Review (render, memory, budgets)
- Accessibility Review (keyboard, ARIA, focus, visual, AT)
- Security Review (input, XSS, secrets, data)
- Design & UX Review (consistency, experience, responsive)
- Git & Process Review (commits, branch, PR description)
- Summary & Sign-off

---

## Development Workflow

### Before Starting

```bash
git checkout -b feat/wizard-step-1    # Feature branch
npm install                           # Dependencies
npm run dev                            # Start dev server
```

### During Development

1. Follow code templates from Quick Reference
2. Use naming conventions table
3. Organize files in standard directory structure
4. Write tests alongside code (aim for >85% coverage)

### Before Creating PR

```bash
npm run lint              # ✅ Must pass
npm run build             # ✅ Must pass
npm run test --coverage   # ✅ >85% required
```

### PR Review

1. Author: Create PR with clear description
2. CI: Automated checks run (lint, test, build)
3. Reviewer: Use REVIEW_CHECKLIST_TEMPLATE.md
4. Author: Address feedback
5. Reviewer: Approve or request changes
6. Merge: Squash commits and merge to main

---

## Quality Gates Summary

### Automated Checks (Fail = Blocks Merge)

| Check | Tool | Pass Criteria |
|-------|------|---|
| Linting | ESLint | Zero errors |
| Type Safety | TypeScript | Zero errors (`npm run build`) |
| Unit Tests | Vitest | >85% coverage |
| E2E Tests | Playwright | All pass |

### Manual Review Checks

| Check | Requirement | Severity |
|-------|-------------|----------|
| Code Patterns | Follows React/TS standards | Critical |
| Performance | Meets budgets | Critical |
| Accessibility | Keyboard + ARIA compliant | Critical |
| Documentation | JSDoc + inline comments | High |
| Testing | Coverage >85% | High |
| Security | Input validation, no XSS | Critical |

---

## Performance Requirements

Quick reference - full details in Standards section 7:

| Target | Limit | Measurement |
|--------|-------|-------------|
| Component Load | <2 seconds | Lighthouse |
| Step Transition | <100ms | DevTools Performance |
| Score Rendering | <500ms | DevTools Performance |
| Audio Latency | <200ms | Browser DevTools |
| Component Size | <50KB (gzipped) | `npm run build` output |

---

## Accessibility Requirements

Quick reference - full details in Standards section 8:

- **Keyboard**: Tab, Shift+Tab, Enter, Space, Escape, Arrow keys
- **Focus**: Visible indicators, proper tab order, trap in modals
- **ARIA**: Labels, descriptions, roles where needed
- **Contrast**: 4.5:1 text ratio minimum (WCAG AA)
- **Semantic HTML**: `<button>`, `<form>`, `<input>` not `<div>`
- **Screen Readers**: Tested with NVDA/JAWS/VoiceOver

---

## Common Issues & Solutions

### TypeScript Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| `any` type errors | Use proper types | Standards 1 |
| Missing return types | Add explicit return type | Standards 1 |
| Unused variables | Remove or use if needed | ESLint |

### React Pattern Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| Prop drilling | Use context/custom hooks | Standards 2 |
| Too many useState calls | Use useReducer | Standards 2 |
| Memory leak | Add cleanup in useEffect | Standards 2 |

### Performance Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| Excessive re-renders | Use useMemo/useCallback | Standards 7 |
| Slow rendering | Move to web worker | Quick Ref |
| Memory bloat | Memoize, lazy load | Standards 7 |

### Accessibility Issues

| Issue | Solution | Reference |
|-------|----------|-----------|
| Can't keyboard navigate | Add keyboard handlers | Standards 8 |
| No focus visible | Add focus styles | Standards 8 |
| Missing ARIA labels | Add aria-label | Standards 8 |

---

## Standards Governance

### Who Reviews Standards?

- **Code Quality Team**: Maintains standards document
- **Accessibility Specialist**: Reviews a11y requirements
- **Performance Team**: Monitors performance budgets
- **Architecture Lead**: Reviews design patterns

### Requesting Changes to Standards

1. File issue with proposed change
2. Include rationale and examples
3. Discuss with quality lead
4. Update all documents if approved
5. Notify team of changes

### Current Version

- **Version**: 1.0
- **Released**: 2026-02-04
- **Last Updated**: 2026-02-04
- **Status**: Active

### Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-02-04 | Initial release |

---

## Training Materials

### For New Team Members

1. **Day 1**: Read QUICK_REFERENCE.md
2. **Day 2**: Read sections 1-3 of wizard_quality_standards.md
3. **Day 3**: Write first component following templates
4. **Day 4**: Have code reviewed using REVIEW_CHECKLIST_TEMPLATE.md
5. **Week 2**: Review others' code, learn patterns

### For Code Reviewers

1. Familiarize with REVIEW_CHECKLIST_TEMPLATE.md
2. Read Standards sections 6-14
3. Practice on PRs with experienced reviewers
4. Become official reviewer after 10+ reviews

### For Performance Engineers

1. Read Standards section 7 (Performance Budgets)
2. Read Standards section 12 (Performance Monitoring)
3. Measure baselines using provided tools
4. Track metrics over time

### For Accessibility Specialists

1. Read Standards section 8 (Accessibility)
2. Read Standards section 13 (Accessibility Testing)
3. Review accessibility checklist in templates
4. Run automated and manual tests

---

## Tools & Resources

### Development Tools

| Tool | Purpose | Link |
|------|---------|------|
| TypeScript | Type safety | https://www.typescriptlang.org/ |
| ESLint | Code linting | https://eslint.org/ |
| Vitest | Unit testing | https://vitest.dev/ |
| Playwright | E2E testing | https://playwright.dev/ |
| React DevTools | Component debugging | Browser extension |
| Chrome DevTools | Performance/accessibility | Built-in to Chrome |

### Reference Documentation

| Resource | Purpose | Link |
|----------|---------|------|
| React Docs | React patterns | https://react.dev/ |
| TypeScript Handbook | TypeScript features | https://www.typescriptlang.org/docs/ |
| MDN Web Docs | Web standards | https://developer.mozilla.org/ |
| WCAG Guidelines | Accessibility | https://www.w3.org/WAI/WCAG21/quickref/ |
| Tailwind CSS | Styling | https://tailwindcss.com/ |
| Testing Library | Component testing | https://testing-library.com/ |

### Automated Tools

| Tool | Purpose |
|------|---------|
| ESLint | Code style and best practices |
| TypeScript | Type checking |
| Vitest | Unit test runner |
| Playwright | E2E test runner |
| GitHub Actions | CI/CD automation |

---

## FAQ

### Q: What if my component fails TypeScript compilation?
**A**: Fix the TypeScript errors before committing. See Standards section 1 for guidance. No `any` types allowed without justification.

### Q: My code passes tests but is slow. What do I do?
**A**: Run Chrome DevTools Performance tab or React DevTools Profiler. See Standards section 7 for measurement tools. Use useMemo/useCallback to memoize. See Quick Reference performance tips.

### Q: How do I know if my component is accessible?
**A**: Use the Accessibility Checklist in the Review Template. Test keyboard navigation, ARIA labels, contrast, and with screen readers. See Standards section 13 for testing approaches.

### Q: Can I use `any` type?
**A**: Only with explicit `// @ts-ignore` comment and documented justification. Strongly discouraged. Use `unknown` instead. See Standards section 1.

### Q: What's the minimum test coverage required?
**A**: 85% coverage (statements, branches, functions, lines). Coverage below 85% blocks PR merge. See Standards section 10.

### Q: How should I organize my new component?
**A**: Follow directory structure in Quick Reference and Standards section 4. Components in `components/wizard/`, hooks in `hooks/`, types in `types/`, utils in `utils/`.

### Q: Who should review my code?
**A**: At least one team member familiar with these standards. Preferably someone who has reviewed similar components. Code review ensures standards compliance.

### Q: What happens if standards aren't followed?
**A**: ESLint catches style issues (auto-fixable). TypeScript catches type issues (blocks build). Tests check coverage (blocks merge). Manual review catches pattern issues. See Standards section 14.

---

## Contact & Support

### Getting Help

- **Quick Question**: Post in team Slack channel
- **Standards Question**: Open issue or ask code review lead
- **Bug/Enhancement**: File GitHub issue
- **Training**: Ask code quality lead

### Key Contacts

- **Code Quality Lead**: [Name/Channel]
- **Accessibility Review**: [Name/Channel]
- **Performance Team**: [Name/Channel]
- **Architecture**: [Name/Channel]

---

## Checklist Before Your First PR

- [ ] Read QUICK_REFERENCE.md
- [ ] Cloned repo and dependencies installed
- [ ] Created feature branch from main
- [ ] Ran `npm run dev` successfully
- [ ] Reviewed code templates in Quick Reference
- [ ] Followed naming conventions for all items
- [ ] Organized files in standard structure
- [ ] Wrote tests alongside code (aim >85%)
- [ ] JSDoc comments on exported items
- [ ] Ran `npm run lint` - passes ✓
- [ ] Ran `npm run build` - passes ✓
- [ ] Ran `npm run test` - coverage >85% ✓
- [ ] Tested keyboard navigation
- [ ] Tested with screen reader
- [ ] Reviewed REVIEW_CHECKLIST_TEMPLATE.md
- [ ] Created PR with clear description
- [ ] Ready for code review!

---

## Document Map

```
docs/standards/
├── INDEX.md (this file)
│   └── Overview and navigation
├── QUICK_REFERENCE.md
│   └── One-page essential guide for developers
├── wizard_quality_standards.md
│   └── Complete 500+ line standards document
├── REVIEW_CHECKLIST_TEMPLATE.md
│   └── For every PR code review
└── README.md (future)
    └── Overview of standards program
```

---

## Revision History

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2026-02-04 | 1.0 | Initial standards release | Code Quality Team |

---

**Last Updated**: 2026-02-04
**Status**: Active
**Approval**: Code Quality Team Lead
**Next Review**: Q2 2026
