# Micro-Interactions System Guide

## Overview

The MPN Conductor micro-interactions system provides a universal, accessible animation framework with 10/10 polish. All animations respect `prefers-reduced-motion` and use CSS custom properties for consistency.

## Quick Start

### 1. CSS Classes (No JavaScript Required)

```jsx
// Button with hover scale and press effect
<button className="btn-interactive">Click Me</button>

// Card with lift effect on hover
<div className="card-interactive">Content</div>

// Elements that animate on scroll
<div className="scroll-reveal">Fades in when scrolled into view</div>
<div className="scroll-reveal-left">Slides in from left</div>
<div className="scroll-reveal-right">Slides in from right</div>
<div className="scroll-reveal-scale">Scales up when visible</div>
```

### 2. JavaScript Utilities

```tsx
import {
  initScrollReveal,
  triggerSuccess,
  triggerError,
  addRipple,
  prefersReducedMotion
} from '@/lib/micro-interactions';

// Initialize scroll animations in useEffect
useEffect(() => {
  const cleanup = initScrollReveal();
  return cleanup;
}, []);

// Trigger success/error feedback
const handleSubmit = async () => {
  try {
    await submitForm();
    triggerSuccess(buttonRef.current);
  } catch {
    triggerError(buttonRef.current);
  }
};

// Add ripple effect on click
<button onClick={addRipple}>Ripple Button</button>
```

## Animation Classes Reference

### Timing Tokens (CSS Variables)
```css
--duration-instant: 50ms;   /* Micro-feedback */
--duration-fast: 100ms;     /* Quick responses */
--duration-normal: 200ms;   /* Standard transitions */
--duration-slow: 300ms;     /* Emphasis */
--duration-slower: 500ms;   /* Modal/overlay */
--duration-slowest: 800ms;  /* Page transitions */
```

### Easing Functions
```css
--ease-out: cubic-bezier(0.0, 0.0, 0.2, 1);      /* Deceleration */
--ease-in: cubic-bezier(0.4, 0.0, 1, 1);         /* Acceleration */
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);  /* Playful */
--ease-spring: cubic-bezier(0.175, 0.885, 0.32, 1.275); /* Natural */
```

### Button Interactions
| Class | Effect |
|-------|--------|
| `btn-interactive` | Scale + shadow on hover, press effect |
| `btn-ghost` | Subtle background fill on hover |
| `btn-pulse` | Attention-grabbing pulse animation |
| `btn-glow` | Glowing border effect |

### Card & Container Effects
| Class | Effect |
|-------|--------|
| `card-interactive` | Lift with shadow on hover |
| `card-tilt` | 3D perspective tilt on hover |
| `hover-lift` | Simple upward lift |
| `hover-glow` | Glowing outline |

### Loading States
| Class | Effect |
|-------|--------|
| `skeleton` | Shimmer loading placeholder |
| `loading-dots` | Three bouncing dots |
| `loading-spinner` | Rotating spinner |
| `loading-bar` | Expanding progress bar |

### Feedback Animations
| Class | Effect |
|-------|--------|
| `animate-success` | Green flash + scale pulse |
| `animate-error` | Red flash + shake |
| `shake` | Horizontal shake |
| `pulse-attention` | Scale pulse for attention |

### Stagger Animations
```jsx
// Container with staggered children
<div className="stagger-container">
  <div className="stagger-item">Item 1</div>
  <div className="stagger-item">Item 2</div>
  <div className="stagger-item">Item 3</div>
</div>

// Fast stagger variant
<div className="stagger-container stagger-fast">...</div>
```

### Scroll-Triggered Animations
```jsx
// Initialize in useEffect
useEffect(() => {
  const cleanup = initScrollReveal({
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });
  return cleanup;
}, []);

// Apply classes to elements
<section className="scroll-reveal">Fade in</section>
<div className="scroll-reveal-left">Slide from left</div>
<div className="scroll-reveal-right">Slide from right</div>
<div className="scroll-reveal-scale">Scale up</div>
```

### Modal & Overlay Animations
| Class | Effect |
|-------|--------|
| `modal-enter` | Scale up from 95% |
| `modal-exit` | Scale down + fade |
| `overlay-enter` | Fade in backdrop |
| `overlay-exit` | Fade out backdrop |
| `drawer-enter-right` | Slide in from right |
| `drawer-enter-left` | Slide in from left |

### Dropdown & Menu
| Class | Effect |
|-------|--------|
| `dropdown-enter` | Scale + slide down |
| `dropdown-exit` | Scale + slide up |
| `menu-item-hover` | Slide highlight + arrow |

### Tab Animations
| Class | Effect |
|-------|--------|
| `tab-active` | Bottom border slide in |
| `tab-inactive` | Reset for inactive tabs |

### MPN-Specific Animations
| Class | Effect |
|-------|--------|
| `score-highlight` | Golden glow for score elements |
| `note-enter` | Scale up for new notes |
| `beat-pulse` | Rhythmic pulse for tempo |
| `conductor-wave` | Wave motion for conductor UI |

## Accessibility

All animations automatically respect user preferences:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Check programmatically:
```tsx
import { prefersReducedMotion } from '@/lib/micro-interactions';

if (!prefersReducedMotion()) {
  // Run animation
}
```

## Utility Classes

### Quick Animations
```jsx
<div className="animate-fade-in">Fade in</div>
<div className="animate-slide-up">Slide up</div>
<div className="animate-slide-down">Slide down</div>
<div className="animate-scale-in">Scale in</div>
<div className="animate-bounce-in">Bounce in</div>
```

### Animation Delays
```jsx
<div className="delay-100">100ms delay</div>
<div className="delay-200">200ms delay</div>
<div className="delay-300">300ms delay</div>
<div className="delay-500">500ms delay</div>
```

## Examples

### Form with Feedback
```tsx
function MyForm() {
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submitData();
      triggerSuccess(buttonRef.current);
    } catch (err) {
      triggerError(buttonRef.current);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input className="focus:ring-2 transition-shadow" />
      <button ref={buttonRef} className="btn-interactive">
        Submit
      </button>
    </form>
  );
}
```

### Card Grid with Stagger
```tsx
function CardGrid({ items }) {
  return (
    <div className="stagger-container grid grid-cols-3 gap-4">
      {items.map((item, i) => (
        <div
          key={i}
          className="stagger-item card-interactive"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
```

### Scroll-Reveal Sections
```tsx
function LandingPage() {
  useEffect(() => {
    const cleanup = initScrollReveal();
    return cleanup;
  }, []);

  return (
    <main>
      <section className="scroll-reveal">Hero</section>
      <section className="scroll-reveal-left">Features</section>
      <section className="scroll-reveal-right">Pricing</section>
      <section className="scroll-reveal-scale">CTA</section>
    </main>
  );
}
```

## Print Styles

All animations are disabled for print:
```css
@media print {
  * {
    animation: none !important;
    transition: none !important;
  }
}
```

---

*Generated for MPN Conductor v1.0 - Universal Micro-Interactions System*
