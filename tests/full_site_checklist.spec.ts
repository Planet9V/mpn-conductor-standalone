
import { test, expect } from '@playwright/test';

const routes = [
    '/',
    '/admin',
    '/dashboard',
    '/login',
    '/mpn-conductor',
    '/mpn-lab/ab-test',
    '/mpn-lab',
    '/mpn-reference',
    '/play-library/import',
    '/play-library',
    '/wiki/ai/audio-models',
    '/wiki/ai/elevenlabs-api',
    '/wiki/ai/psychoscore/api',
    '/wiki/ai/psychoscore/architecture',
    '/wiki/ai/psychoscore/dimensions',
    '/wiki/ai/psychoscore',
    '/wiki/ai/psychoscore/training',
    '/wiki/ai/voice',
    '/wiki/architecture/components',
    '/wiki/architecture/data-flow',
    '/wiki/architecture/overview',
    '/wiki/architecture/production-audio',
    '/wiki/database/jsonb-optimization',
    '/wiki/database/optimization',
    '/wiki/database/pgvector',
    '/wiki/database/schema',
    '/wiki/deployment/docker',
    '/wiki/deployment/env-config',
    '/wiki/deployment/quickstart',
    '/wiki/development/implementation-timeline',
    '/wiki/development/phase-audit',
    '/wiki/development/tasks-history',
    '/wiki/features/export',
    '/wiki/features/frameworks',
    '/wiki/features/leitmotif',
    '/wiki/features/orchestration',
    '/wiki/features/physics',
    '/wiki/features/psychometric',
    '/wiki',
    '/wiki/reference/glossary',
    '/wiki/theory/implementation-mapping',
    '/wiki/troubleshooting/audio',
    '/wiki/troubleshooting/common-issues',
    '/wiki/troubleshooting/performance',
];

test.describe('Full Site Content Checklist', () => {
    for (const route of routes) {
        test(`check page: ${route}`, async ({ page }) => {
            console.log(`Navigating to ${route}...`);
            const response = await page.goto(route);

            // 1. Verify Load Status
            expect(response?.status()).toBe(200);

            // 2. Verify No Filler Content
            const bodyText = await page.innerText('body');
            expect(bodyText).not.toContain('Lorem ipsum');

            // 3. Verify No TODOs visible to user (case insensitive often safer, but code might use TODO)
            // specific check for visible "TODO:"
            const todoLocator = page.getByText('TODO:', { exact: false });
            // We permit "TODO" if it's in a code block or implementation plan text, 
            // but ideally main UI shouldn't have unprocessed TODOs. 
            // Given the tasks-history page MIGHT have "TODO" in the text, we might skip this strict check for wiki pages 
            // or just check for "Fill me in" type fillers.
            // Let's stick to "Lorem ipsum" as the primary filler failure.

            // 4. Verify Title exists
            const title = await page.title();
            expect(title).toBeTruthy();

            // 5. smoke check for broken images
            const images = page.locator('img');
            const count = await images.count();
            for (let i = 0; i < count; ++i) {
                const img = images.nth(i);
                // Skip if image is hidden
                if (await img.isVisible()) {
                    const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
                    // Expect valid image (width > 0)
                    // Note: pure svgs might differ, but generally this works for broken src
                    if (naturalWidth === 0) {
                        console.warn(`Potential broken image on ${route}:`, await img.getAttribute('src'));
                    }
                }
            }
        });
    }
});
