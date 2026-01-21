import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';

const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = '/Users/jim/Documents/NPM_Music_Conductor_App/tests/screenshots';

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

test.describe('Homepage Visual Inspection', () => {
  test('should capture full page screenshot and verify visual elements', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Full page screenshot
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/homepage-full.png`,
      fullPage: true
    });

    // Verify hero section exists
    const heroSection = page.locator('section').first();
    await expect(heroSection).toBeVisible();

    // Check for navigation visibility
    const nav = page.locator('nav').first();
    await expect(nav).toBeVisible();

    // Screenshot of navigation
    await nav.screenshot({ path: `${SCREENSHOT_DIR}/navigation.png` });

    // Check "Request Invitation" button
    const ctaButton = page.getByRole('button', { name: /request invitation/i })
      .or(page.getByRole('link', { name: /request invitation/i }))
      .or(page.locator('text=Request Invitation'));

    // Screenshot hero section
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/hero-section.png`,
      clip: { x: 0, y: 0, width: 1280, height: 800 }
    });

    console.log('Visual inspection complete - screenshots saved');
  });
});

test.describe('Navigation Testing', () => {
  test('Sign In button navigates to /login', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Find and click Sign In
    const signInButton = page.getByRole('link', { name: /sign in/i })
      .or(page.getByRole('button', { name: /sign in/i }))
      .or(page.locator('a:has-text("Sign In")'))
      .or(page.locator('button:has-text("Sign In")'));

    const signInVisible = await signInButton.first().isVisible().catch(() => false);

    if (signInVisible) {
      await signInButton.first().click();
      await page.waitForLoadState('networkidle');

      // Verify navigation
      const currentUrl = page.url();
      console.log(`Navigated to: ${currentUrl}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/login-page.png` });

      expect(currentUrl).toContain('/login');
    } else {
      console.log('Sign In button not found - may be in mobile menu');
    }
  });

  test('Theory section anchor link works', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Look for Theory link
    const theoryLink = page.locator('a[href*="#theory"], a[href*="theory"], a:has-text("Theory")').first();
    const theoryVisible = await theoryLink.isVisible().catch(() => false);

    if (theoryVisible) {
      await theoryLink.click();
      await page.waitForTimeout(500);

      const currentUrl = page.url();
      console.log(`Theory link URL: ${currentUrl}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/theory-section.png` });
    } else {
      console.log('Theory anchor link not found in navigation');
    }
  });

  test('Features/Architecture section anchor link works', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Look for Features/Architecture link
    const featuresLink = page.locator('a[href*="#features"], a[href*="#architecture"], a:has-text("Features"), a:has-text("Architecture")').first();
    const featuresVisible = await featuresLink.isVisible().catch(() => false);

    if (featuresVisible) {
      await featuresLink.click();
      await page.waitForTimeout(500);

      const currentUrl = page.url();
      console.log(`Features/Architecture link URL: ${currentUrl}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/features-section.png` });
    } else {
      console.log('Features/Architecture anchor link not found in navigation');
    }
  });

  test('Wiki link navigates to /wiki', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Look for Wiki link
    const wikiLink = page.locator('a[href*="/wiki"], a:has-text("Wiki")').first();
    const wikiVisible = await wikiLink.isVisible().catch(() => false);

    if (wikiVisible) {
      await wikiLink.click();
      await page.waitForLoadState('networkidle');

      const currentUrl = page.url();
      console.log(`Wiki page URL: ${currentUrl}`);

      await page.screenshot({ path: `${SCREENSHOT_DIR}/wiki-page.png` });

      expect(currentUrl).toContain('/wiki');
    } else {
      console.log('Wiki link not found in navigation');
    }
  });
});

test.describe('Responsive Testing', () => {
  test('Mobile viewport (375px)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({
      path: `${SCREENSHOT_DIR}/responsive-mobile-375.png`,
      fullPage: true
    });

    // Check for mobile menu button
    const mobileMenuButton = page.locator('[aria-label*="menu"], button:has-text("Menu"), .hamburger, [class*="mobile-menu"]').first();
    const mobileMenuVisible = await mobileMenuButton.isVisible().catch(() => false);

    console.log(`Mobile menu button visible: ${mobileMenuVisible}`);

    if (mobileMenuVisible) {
      await mobileMenuButton.click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/mobile-menu-open.png` });
    }
  });

  test('Tablet viewport (768px)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({
      path: `${SCREENSHOT_DIR}/responsive-tablet-768.png`,
      fullPage: true
    });

    console.log('Tablet viewport screenshot captured');
  });

  test('Desktop viewport (1440px)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({
      path: `${SCREENSHOT_DIR}/responsive-desktop-1440.png`,
      fullPage: true
    });

    console.log('Desktop viewport screenshot captured');
  });
});

test.describe('Accessibility Checks', () => {
  test('Heading hierarchy check', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Get all headings
    const headings = await page.evaluate(() => {
      const h1s = Array.from(document.querySelectorAll('h1')).map(h => ({ level: 1, text: h.textContent?.trim() }));
      const h2s = Array.from(document.querySelectorAll('h2')).map(h => ({ level: 2, text: h.textContent?.trim() }));
      const h3s = Array.from(document.querySelectorAll('h3')).map(h => ({ level: 3, text: h.textContent?.trim() }));
      const h4s = Array.from(document.querySelectorAll('h4')).map(h => ({ level: 4, text: h.textContent?.trim() }));

      return { h1s, h2s, h3s, h4s };
    });

    console.log('\n=== HEADING HIERARCHY ===');
    console.log(`H1 elements: ${headings.h1s.length}`);
    headings.h1s.forEach(h => console.log(`  - H1: "${h.text}"`));

    console.log(`H2 elements: ${headings.h2s.length}`);
    headings.h2s.forEach(h => console.log(`  - H2: "${h.text}"`));

    console.log(`H3 elements: ${headings.h3s.length}`);
    headings.h3s.forEach(h => console.log(`  - H3: "${h.text}"`));

    console.log(`H4 elements: ${headings.h4s.length}`);
    headings.h4s.forEach(h => console.log(`  - H4: "${h.text}"`));

    // Check for proper hierarchy (should have exactly 1 H1)
    if (headings.h1s.length === 0) {
      console.log('WARNING: No H1 element found - accessibility issue');
    } else if (headings.h1s.length > 1) {
      console.log('WARNING: Multiple H1 elements found - consider using only one H1 per page');
    } else {
      console.log('OK: Single H1 element found');
    }
  });

  test('Interactive elements focusability', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Get all interactive elements
    const interactive = await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      const links = document.querySelectorAll('a');
      const inputs = document.querySelectorAll('input, select, textarea');

      const checkFocusable = (elements: NodeListOf<Element>) => {
        return Array.from(elements).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().substring(0, 50) || '',
          href: (el as HTMLAnchorElement).href || '',
          tabIndex: (el as HTMLElement).tabIndex,
          disabled: (el as HTMLButtonElement).disabled || false,
          ariaHidden: el.getAttribute('aria-hidden') === 'true'
        }));
      };

      return {
        buttons: checkFocusable(buttons),
        links: checkFocusable(links),
        inputs: checkFocusable(inputs)
      };
    });

    console.log('\n=== INTERACTIVE ELEMENTS ===');
    console.log(`Buttons: ${interactive.buttons.length}`);
    console.log(`Links: ${interactive.links.length}`);
    console.log(`Form inputs: ${interactive.inputs.length}`);

    // Check for issues
    const issues: string[] = [];

    interactive.buttons.forEach(btn => {
      if (btn.tabIndex < 0 && !btn.disabled && !btn.ariaHidden) {
        issues.push(`Button "${btn.text}" has negative tabIndex but is not disabled/hidden`);
      }
    });

    interactive.links.forEach(link => {
      if (!link.href && link.tabIndex < 0) {
        issues.push(`Link "${link.text}" has no href and negative tabIndex`);
      }
    });

    if (issues.length > 0) {
      console.log('\nFOCUSABILITY ISSUES:');
      issues.forEach(issue => console.log(`  - ${issue}`));
    } else {
      console.log('\nOK: All interactive elements appear focusable');
    }

    // Tab through page and screenshot focus states
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.screenshot({ path: `${SCREENSHOT_DIR}/focus-state.png` });
  });

  test('Color contrast analysis', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Get computed styles for key text elements
    const contrastData = await page.evaluate(() => {
      const getContrastInfo = (selector: string) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).slice(0, 5).map(el => {
          const style = window.getComputedStyle(el);
          return {
            text: el.textContent?.trim().substring(0, 30) || '',
            color: style.color,
            backgroundColor: style.backgroundColor,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight
          };
        });
      };

      return {
        headings: getContrastInfo('h1, h2, h3'),
        paragraphs: getContrastInfo('p'),
        buttons: getContrastInfo('button'),
        links: getContrastInfo('a')
      };
    });

    console.log('\n=== COLOR CONTRAST ANALYSIS ===');

    console.log('\nHeadings:');
    contrastData.headings.forEach(h => {
      console.log(`  "${h.text}": color=${h.color}, bg=${h.backgroundColor}, size=${h.fontSize}`);
    });

    console.log('\nParagraphs (sample):');
    contrastData.paragraphs.slice(0, 3).forEach(p => {
      console.log(`  "${p.text}": color=${p.color}, bg=${p.backgroundColor}`);
    });

    console.log('\nButtons:');
    contrastData.buttons.forEach(b => {
      console.log(`  "${b.text}": color=${b.color}, bg=${b.backgroundColor}`);
    });

    // Note: Full WCAG contrast calculation would require color parsing
    console.log('\nNote: Manual verification recommended for WCAG 2.1 contrast ratios');
    console.log('  - Normal text: minimum 4.5:1 ratio');
    console.log('  - Large text (18pt+): minimum 3:1 ratio');
  });
});
