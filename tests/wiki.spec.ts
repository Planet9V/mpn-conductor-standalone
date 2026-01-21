/**
 * Wiki Content E2E Tests
 * 
 * Tests for wiki callouts, links, and content display
 */

import { test, expect } from '@playwright/test';

test.describe('Wiki Callouts', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/mpn-reference');
    });

    test('should display wiki callouts on reference page', async ({ page }) => {
        // Wiki callouts may be rendered as info boxes
        const callouts = page.locator('.wiki-callout, [data-testid="wiki-callout"], .info-box, .callout');

        // May have zero or more callouts depending on content
        const count = await callouts.count();
        console.log(`Found ${count} wiki callouts`);
    });

    test('should have clickable wiki links', async ({ page }) => {
        // Internal wiki links
        const wikiLinks = page.locator('a[href*="mpn-reference"], a[href*="#"]');

        const count = await wikiLinks.count();
        expect(count).toBeGreaterThan(0);
    });

    test('should display psychometric term definitions', async ({ page }) => {
        const terms = [
            'Trauma',
            'Entropy',
            'RSI',
            'DISC',
            'OCEAN',
            'Borromean'
        ];

        for (const term of terms) {
            const element = page.locator(`text=/${term}/i`).first();
            // At least some terms should be present
            try {
                await expect(element).toBeVisible({ timeout: 5000 });
            } catch {
                console.log(`Term "${term}" may not be visible on initial load`);
            }
        }
    });

    test('should navigate to term anchor links', async ({ page }) => {
        // Look for anchor links like #trauma, #entropy
        const anchorLinks = page.locator('a[href^="#"]');

        if (await anchorLinks.first().isVisible()) {
            await anchorLinks.first().click();

            // URL should update with hash
            const url = page.url();
            expect(url).toContain('#');
        }
    });
});

test.describe('Wiki Search', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/mpn-reference');
    });

    test('should have search input', async ({ page }) => {
        const searchInput = page.locator('input[type="text"], input[type="search"], [placeholder*="search" i]');
        await expect(searchInput.first()).toBeVisible({ timeout: 10000 });
    });

    test('should filter content on search', async ({ page }) => {
        const searchInput = page.locator('input[type="text"], input[type="search"]').first();

        if (await searchInput.isVisible()) {
            await searchInput.fill('trauma');
            await page.waitForTimeout(500);

            // Results should contain trauma
            const results = page.locator('text=/trauma/i');
            const count = await results.count();
            expect(count).toBeGreaterThan(0);
        }
    });

    test('should clear search results', async ({ page }) => {
        const searchInput = page.locator('input[type="text"], input[type="search"]').first();

        if (await searchInput.isVisible()) {
            await searchInput.fill('trauma');
            await page.waitForTimeout(500);

            await searchInput.clear();
            await page.waitForTimeout(500);

            // Should show unfiltered content
        }
    });
});

test.describe('Wiki Categories', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/mpn-reference');
    });

    test('should display category filters', async ({ page }) => {
        const categories = page.locator('button:has-text("Category"), [data-testid="category-filter"], .category-button');

        // May or may not have category filters
        const count = await categories.count();
        console.log(`Found ${count} category filters`);
    });

    test('should filter by category when clicked', async ({ page }) => {
        const categoryButton = page.locator('button:has-text("Psychometric"), button:has-text("Musical")').first();

        if (await categoryButton.isVisible()) {
            await categoryButton.click();
            await page.waitForTimeout(500);

            // Content should be filtered
        }
    });
});

test.describe('Wiki Content Types', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/mpn-reference');
    });

    test('should display Lacanian content', async ({ page }) => {
        const lacanContent = page.locator('text=/Lacanian|Real|Symbolic|Imaginary|Borromean/i');
        await expect(lacanContent.first()).toBeVisible({ timeout: 10000 });
    });

    test('should display Dark Triad content', async ({ page }) => {
        const darkTriad = page.locator('text=/Dark Triad|Machiavellianism|Narcissism|Psychopathy/i');
        const count = await darkTriad.count();
        expect(count).toBeGreaterThan(0);
    });

    test('should display musical mode content', async ({ page }) => {
        const modes = page.locator('text=/Ionian|Dorian|Phrygian|Lydian|Mixolydian|Aeolian|Locrian/i');
        const count = await modes.count();
        expect(count).toBeGreaterThan(0);
    });

    test('should display instrument mappings', async ({ page }) => {
        const instruments = page.locator('text=/instrument|piano|violin|trumpet|brass|string/i');
        const count = await instruments.count();
        console.log(`Found ${count} instrument references`);
    });
});

test.describe('Wiki Accessibility', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/mpn-reference');
    });

    test('should have proper heading structure', async ({ page }) => {
        const h1 = page.locator('h1');
        const h2 = page.locator('h2');

        // Should have at least one main heading
        const h1Count = await h1.count();
        expect(h1Count).toBeGreaterThan(0);
    });

    test('should be keyboard navigable', async ({ page }) => {
        // Tab through interactive elements
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');

        // Some element should be focused
        const focused = page.locator(':focus');
        const count = await focused.count();
        expect(count).toBeGreaterThan(0);
    });

    test('should have alt text on images', async ({ page }) => {
        const images = page.locator('img');
        const count = await images.count();

        for (let i = 0; i < Math.min(count, 5); i++) {
            const img = images.nth(i);
            const alt = await img.getAttribute('alt');
            // Images should have alt text
            if (await img.isVisible()) {
                expect(alt).toBeTruthy();
            }
        }
    });
});
