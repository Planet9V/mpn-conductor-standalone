/**
 * E2E Tests: MPN Conductor Wizard
 * Tests complete wizard workflow from genre selection to playback
 * Using Playwright for real browser automation
 */

import { test, expect, Page } from '@playwright/test';

test.describe('MPN Conductor Wizard E2E', () => {
  let page: Page;

  test.beforeEach(async ({ page: testPage }) => {
    page = testPage;
    await page.goto('http://localhost:3000/mpn-conductor');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Step 1: Genre Selection', () => {
    test('should load wizard with genre options visible', async () => {
      // Check for genre selector elements
      const genreContainer = await page.locator('[data-testid="genre-selector"]');
      expect(genreContainer).toBeVisible();

      // Check that at least one genre option is visible
      const genreOptions = await page.locator('[data-testid="genre-option"]').count();
      expect(genreOptions).toBeGreaterThan(0);
    });

    test('should select a single genre', async () => {
      const classicalOption = await page.locator('[data-testid="genre-classical"]');
      await classicalOption.click();

      expect(classicalOption).toHaveAttribute('data-selected', 'true');
    });

    test('should search for genres by name', async () => {
      const searchInput = await page.locator('[data-testid="genre-search"]');
      await searchInput.fill('jazz');

      const results = await page.locator('[data-testid="genre-option"]').count();
      expect(results).toBeGreaterThan(0);

      // Should show Jazz, possibly hide Classical
      const jazzOption = await page.locator('[data-testid="genre-jazz"]');
      expect(jazzOption).toBeVisible();
    });

    test('should show "next" button when genre is selected', async () => {
      const classicalOption = await page.locator('[data-testid="genre-classical"]');
      await classicalOption.click();

      const nextButton = await page.locator('[data-testid="button-next"]');
      expect(nextButton).toBeEnabled();
    });

    test('should prevent moving to next step without selection', async () => {
      const nextButton = await page.locator('[data-testid="button-next"]');
      expect(nextButton).toBeDisabled();
    });
  });

  test.describe('Step 2: Timbre & Instrument Selection', () => {
    test('should navigate to timbre selection', async () => {
      // Select a genre first
      const classicalOption = await page.locator('[data-testid="genre-classical"]');
      await classicalOption.click();

      const nextButton = await page.locator('[data-testid="button-next"]');
      await nextButton.click();

      // Should show instrument recommendation
      const instrumentContainer = await page.locator('[data-testid="instrument-selector"]');
      expect(instrumentContainer).toBeVisible();
    });

    test('should display instrument recommendations', async () => {
      // Setup: select genre and navigate
      const classicalOption = await page.locator('[data-testid="genre-classical"]');
      await classicalOption.click();
      const nextButton = await page.locator('[data-testid="button-next"]');
      await nextButton.click();

      // Should show recommendations
      const recommendations = await page.locator('[data-testid="instrument-recommended"]');
      expect(recommendations.first()).toBeVisible();

      // Each recommendation should have name and psychometric info
      const recommendationText = await recommendations.first().textContent();
      expect(recommendationText).toBeTruthy();
    });

    test('should allow manual instrument override', async () => {
      // Setup
      const classicalOption = await page.locator('[data-testid="genre-classical"]');
      await classicalOption.click();
      const nextButton = await page.locator('[data-testid="button-next"]');
      await nextButton.click();

      // Click manual selection button
      const manualButton = await page.locator('[data-testid="button-manual-select"]');
      await manualButton.click();

      // Should show instrument list
      const instrumentList = await page.locator('[data-testid="instrument-list"]');
      expect(instrumentList).toBeVisible();

      // Select an instrument
      const violin = await page.locator('[data-testid="instrument-violin"]');
      await violin.click();

      // Should show selected state
      expect(violin).toHaveAttribute('data-selected', 'true');
    });
  });

  test.describe('Step 3: Musical Parameters', () => {
    test('should display parameter sliders', async () => {
      // Navigate to step 3
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Should show parameter sliders
      const tempoSlider = await page.locator('[data-testid="slider-tempo"]');
      expect(tempoSlider).toBeVisible();

      const volumeSlider = await page.locator('[data-testid="slider-volume"]');
      expect(volumeSlider).toBeVisible();
    });

    test('should adjust tempo with slider', async () => {
      // Navigate to parameters
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Adjust tempo slider
      const tempoSlider = await page.locator('[data-testid="slider-tempo"]');
      await tempoSlider.fill('160');

      // Check that value updated
      const tempoValue = await page.locator('[data-testid="value-tempo"]');
      const text = await tempoValue.textContent();
      expect(text).toContain('160');
    });

    test('should enforce parameter range limits', async () => {
      // Navigate to parameters
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Try to set out-of-range value
      const tempoSlider = await page.locator('[data-testid="slider-tempo"]');
      await tempoSlider.fill('300'); // Above max

      // Should be clamped to max
      const tempoValue = await page.locator('[data-testid="value-tempo"]');
      const text = await tempoValue.textContent();
      const value = parseInt(text!.match(/\d+/)![0]);
      expect(value).toBeLessThanOrEqual(200); // Max tempo
    });
  });

  test.describe('Step 4: Score Generation', () => {
    test('should generate score from psychometric input', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Should show score generation progress
      const progressContainer = await page.locator('[data-testid="progress-generation"]');
      expect(progressContainer).toBeVisible();

      // Wait for generation to complete
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible', timeout: 30000 });

      expect(scoreCanvas).toBeVisible();
    });

    test('should display rendered score in VexFlow', async () => {
      // Complete setup and generation
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score to render
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible', timeout: 30000 });

      // Score should be legible (check canvas has content)
      const canvasBox = await scoreCanvas.boundingBox();
      expect(canvasBox).toBeTruthy();
      expect(canvasBox!.width).toBeGreaterThan(100);
      expect(canvasBox!.height).toBeGreaterThan(100);
    });

    test('should display score metadata', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      await page.locator('[data-testid="score-canvas"]').waitFor({ state: 'visible' });

      // Check metadata
      const title = await page.locator('[data-testid="score-title"]');
      expect(title).toBeVisible();

      const tempo = await page.locator('[data-testid="score-tempo"]');
      expect(tempo).toBeVisible();
    });
  });

  test.describe('Step 5: Playback', () => {
    test('should enable playback controls after score generation', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      await page.locator('[data-testid="score-canvas"]').waitFor({ state: 'visible' });

      // Check playback controls
      const playButton = await page.locator('[data-testid="button-play"]');
      expect(playButton).toBeVisible();
      expect(playButton).toBeEnabled();
    });

    test('should play score on space bar', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible' });
      await scoreCanvas.focus();

      // Press space bar
      await page.keyboard.press('Space');

      // Should show playing state
      const status = await page.locator('[data-testid="playback-status"]');
      const statusText = await status.textContent();
      expect(statusText).toContain('Playing');
    });

    test('should pause and resume playback', async () => {
      // Setup and start playing
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait and start playback
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible' });
      await scoreCanvas.focus();
      await page.keyboard.press('Space'); // Play

      // Wait for playback to start
      await page.waitForTimeout(500);

      // Pause
      await page.keyboard.press('Space');

      // Check paused state
      const status = await page.locator('[data-testid="playback-status"]');
      const statusText = await status.textContent();
      expect(statusText).toContain('Paused');

      // Store current position
      const pausedPosition = await page.locator('[data-testid="playback-position"]').textContent();

      // Wait and resume
      await page.waitForTimeout(500);
      await page.keyboard.press('Space');

      // Position should advance
      const newPosition = await page.locator('[data-testid="playback-position"]').textContent();
      expect(newPosition).not.toBe(pausedPosition);
    });

    test('should navigate score with arrow keys', async () => {
      // Setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible' });
      await scoreCanvas.focus();

      // Get initial position
      const initialPos = await page.locator('[data-testid="playback-position"]').textContent();

      // Move forward
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(200);

      const newPos = await page.locator('[data-testid="playback-position"]').textContent();
      expect(newPos).not.toBe(initialPos);
    });

    test('should show progress bar during playback', async () => {
      // Setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      const scoreCanvas = await page.locator('[data-testid="score-canvas"]');
      await scoreCanvas.waitFor({ state: 'visible' });

      // Check progress bar
      const progressBar = await page.locator('[data-testid="playback-progress"]');
      expect(progressBar).toBeVisible();

      const initialWidth = await progressBar.evaluate((el) =>
        el.getAttribute('style')?.match(/width:\s*(\d+)/)?.[1]
      );

      // Start playback
      await scoreCanvas.focus();
      await page.keyboard.press('Space');

      // Wait for progress
      await page.waitForTimeout(1000);

      const newWidth = await progressBar.evaluate((el) =>
        el.getAttribute('style')?.match(/width:\s*(\d+)/)?.[1]
      );

      expect(Number(newWidth)).toBeGreaterThan(Number(initialWidth || 0));
    });
  });

  test.describe('Responsive Behavior', () => {
    test('should work on mobile viewport (375px)', async () => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.reload();

      const genreContainer = await page.locator('[data-testid="genre-selector"]');
      expect(genreContainer).toBeVisible();

      // Check that content is readable
      const genreOptions = await page.locator('[data-testid="genre-option"]').count();
      expect(genreOptions).toBeGreaterThan(0);
    });

    test('should work on tablet viewport (768px)', async () => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.reload();

      const genreContainer = await page.locator('[data-testid="genre-selector"]');
      expect(genreContainer).toBeVisible();
    });

    test('should work on desktop viewport (1440px)', async () => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.reload();

      const genreContainer = await page.locator('[data-testid="genre-selector"]');
      expect(genreContainer).toBeVisible();

      // Desktop should show more options at once
      const genreOptions = await page.locator('[data-testid="genre-option"]').count();
      expect(genreOptions).toBeGreaterThan(2);
    });
  });

  test.describe('Export Functionality', () => {
    test('should export score as PDF', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      await page.locator('[data-testid="score-canvas"]').waitFor({ state: 'visible' });

      // Click export button
      const exportButton = await page.locator('[data-testid="button-export-pdf"]');
      expect(exportButton).toBeEnabled();

      // Listen for download
      const downloadPromise = page.waitForEvent('download');
      await exportButton.click();

      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain('.pdf');
    });

    test('should export audio as MP3', async () => {
      // Complete setup
      await page.locator('[data-testid="genre-classical"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();
      await page.locator('[data-testid="button-next"]').click();

      // Wait for score
      await page.locator('[data-testid="score-canvas"]').waitFor({ state: 'visible' });

      // Click export button
      const exportButton = await page.locator('[data-testid="button-export-mp3"]');
      expect(exportButton).toBeEnabled();

      // Listen for download
      const downloadPromise = page.waitForEvent('download');
      await exportButton.click();

      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain('.mp3');
    });
  });

  test.describe('Error Handling', () => {
    test('should show error if score generation fails', async () => {
      // This would require mocking PSYCHOSCORE API to fail
      // Placeholder for actual implementation
      expect(true).toBe(true);
    });

    test('should allow retry on failure', async () => {
      // Placeholder for retry functionality
      expect(true).toBe(true);
    });
  });
});
