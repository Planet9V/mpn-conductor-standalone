/**
 * API Endpoint Verification Tests
 * Tests critical API endpoints for the musical scenario workflow
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

describe('Musical Scenario API Endpoints', () => {
  let testScenarioId: string;
  let testCharacterId: string;
  let testInstrumentId: string;

  describe('Phase 1: CSV Import Endpoints', () => {
    it('should verify /api/mpn/import-scenario endpoint exists', async () => {
      const response = await fetch(`${BASE_URL}/api/mpn/import-scenario`, {
        method: 'OPTIONS', // Check if endpoint exists
      });

      expect(response.status).not.toBe(404);

      console.log('✓ Import scenario endpoint exists:', {
        status: response.status,
        headers: Object.fromEntries(response.headers.entries()),
      });
    });

    it('should import a valid scenario from CSV data', async () => {
      const testScenario = {
        scenario_name: 'E2E Test Scenario',
        scenario_metadata: {
          description: 'Integration test scenario',
          created_at: new Date().toISOString(),
        },
        characters: [
          {
            character_name: 'Test Character 1',
            traits: {
              openness: 0.8,
              conscientiousness: 0.7,
              extraversion: 0.6,
              agreeableness: 0.75,
              neuroticism: 0.4,
            },
          },
          {
            character_name: 'Test Character 2',
            traits: {
              openness: 0.6,
              conscientiousness: 0.8,
              extraversion: 0.7,
              agreeableness: 0.65,
              neuroticism: 0.5,
            },
          },
        ],
      };

      const response = await fetch(`${BASE_URL}/api/mpn/import-scenario`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testScenario),
      });

      const data = await response.json();

      console.log('Import Response:', {
        status: response.status,
        data,
      });

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.scenario_id).toBeDefined();

      testScenarioId = data.scenario_id;
      testCharacterId = data.characters?.[0]?.character_id;

      console.log('✓ Scenario imported successfully:', {
        scenario_id: testScenarioId,
        character_count: data.characters?.length,
      });
    });

    it('should reject invalid CSV data with proper error', async () => {
      const invalidScenario = {
        scenario_name: '', // Invalid: empty name
        characters: [], // Invalid: no characters
      };

      const response = await fetch(`${BASE_URL}/api/mpn/import-scenario`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidScenario),
      });

      const data = await response.json();

      console.log('Validation Error Response:', {
        status: response.status,
        error: data.error,
      });

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();
      expect(data.error).toContain('validation');

      console.log('✓ Validation working correctly');
    });
  });

  describe('Phase 2: Instrument Assignment Endpoints', () => {
    beforeAll(() => {
      if (!testScenarioId || !testCharacterId) {
        throw new Error('Test scenario not created. Run import tests first.');
      }
    });

    it('should verify /api/mpn/assign-instrument endpoint exists', async () => {
      const response = await fetch(`${BASE_URL}/api/mpn/assign-instrument`, {
        method: 'OPTIONS',
      });

      expect(response.status).not.toBe(404);

      console.log('✓ Assign instrument endpoint exists:', {
        status: response.status,
      });
    });

    it('should retrieve available instruments', async () => {
      const response = await fetch(`${BASE_URL}/api/mpn/instruments`, {
        method: 'GET',
      });

      const data = await response.json();

      console.log('Available Instruments:', {
        status: response.status,
        count: data.instruments?.length,
        sample: data.instruments?.[0],
      });

      expect(response.status).toBe(200);
      expect(data.instruments).toBeDefined();
      expect(data.instruments.length).toBeGreaterThan(0);

      testInstrumentId = data.instruments[0].instrument_id;

      console.log('✓ Instruments retrieved successfully');
    });

    it('should assign instrument to character', async () => {
      const assignment = {
        character_id: testCharacterId,
        instrument_id: testInstrumentId,
        scenario_id: testScenarioId,
      };

      const response = await fetch(`${BASE_URL}/api/mpn/assign-instrument`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(assignment),
      });

      const data = await response.json();

      console.log('Assignment Response:', {
        status: response.status,
        data,
      });

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.assignment_id).toBeDefined();

      console.log('✓ Instrument assigned successfully:', {
        assignment_id: data.assignment_id,
        character: data.character?.character_name,
        instrument: data.instrument?.instrument_name,
      });
    });

    it('should prevent duplicate instrument assignments', async () => {
      const duplicateAssignment = {
        character_id: testCharacterId,
        instrument_id: testInstrumentId,
        scenario_id: testScenarioId,
      };

      const response = await fetch(`${BASE_URL}/api/mpn/assign-instrument`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(duplicateAssignment),
      });

      const data = await response.json();

      console.log('Duplicate Assignment Response:', {
        status: response.status,
        data,
      });

      // Should either succeed (idempotent) or return 409 Conflict
      expect([200, 409]).toContain(response.status);

      console.log('✓ Duplicate assignment handled correctly');
    });
  });

  describe('Phase 3: Psychometric Score Generation', () => {
    beforeAll(() => {
      if (!testCharacterId) {
        throw new Error('Test character not created. Run import tests first.');
      }
    });

    it('should verify /api/mpn/generate-psychometric-score endpoint exists', async () => {
      const response = await fetch(
        `${BASE_URL}/api/mpn/generate-psychometric-score`,
        {
          method: 'OPTIONS',
        }
      );

      expect(response.status).not.toBe(404);

      console.log('✓ Psychometric score endpoint exists');
    });

    it('should generate psychometric score from character traits', async () => {
      const scoreRequest = {
        character_id: testCharacterId,
        traits: {
          openness: 0.8,
          conscientiousness: 0.7,
          extraversion: 0.6,
          agreeableness: 0.75,
          neuroticism: 0.4,
        },
      };

      const response = await fetch(
        `${BASE_URL}/api/mpn/generate-psychometric-score`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(scoreRequest),
        }
      );

      const data = await response.json();

      console.log('Psychometric Score Response:', {
        status: response.status,
        score: data.psychometric_score,
        details: data.details,
      });

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.psychometric_score).toBeDefined();
      expect(data.psychometric_score).toBeGreaterThanOrEqual(0);
      expect(data.psychometric_score).toBeLessThanOrEqual(1);

      console.log('✓ Psychometric score generated successfully:', {
        score: data.psychometric_score,
        character_id: testCharacterId,
      });
    });

    it('should reject invalid trait values', async () => {
      const invalidRequest = {
        character_id: testCharacterId,
        traits: {
          openness: 1.5, // Invalid: > 1.0
          conscientiousness: -0.2, // Invalid: < 0.0
          extraversion: 0.6,
          agreeableness: 0.75,
          neuroticism: 0.4,
        },
      };

      const response = await fetch(
        `${BASE_URL}/api/mpn/generate-psychometric-score`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(invalidRequest),
        }
      );

      const data = await response.json();

      console.log('Invalid Traits Response:', {
        status: response.status,
        error: data.error,
      });

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();

      console.log('✓ Invalid trait validation working');
    });
  });

  describe('Phase 4: Music Generation and Playback', () => {
    beforeAll(() => {
      if (!testScenarioId) {
        throw new Error('Test scenario not created. Run import tests first.');
      }
    });

    it('should verify /api/mpn/generate-music endpoint exists', async () => {
      const response = await fetch(`${BASE_URL}/api/mpn/generate-music`, {
        method: 'OPTIONS',
      });

      expect(response.status).not.toBe(404);

      console.log('✓ Generate music endpoint exists');
    });

    it('should generate musical notation from scenario', async () => {
      const musicRequest = {
        scenario_id: testScenarioId,
        characters: [
          {
            character_id: testCharacterId,
            instrument_id: testInstrumentId,
            psychometric_score: 0.72,
          },
        ],
        generation_params: {
          tempo: 120,
          key: 'C',
          duration: 30, // seconds
        },
      };

      const response = await fetch(`${BASE_URL}/api/mpn/generate-music`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(musicRequest),
      });

      const data = await response.json();

      console.log('Music Generation Response:', {
        status: response.status,
        notation_length: data.notation?.length,
        audio_url: data.audio_url,
        playback_config: data.playback_config,
      });

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.notation || data.audio_url).toBeDefined();

      console.log('✓ Music generated successfully:', {
        notation_present: !!data.notation,
        audio_url_present: !!data.audio_url,
        duration: data.playback_config?.duration,
      });
    });

    it('should verify playback configuration is valid', async () => {
      const musicRequest = {
        scenario_id: testScenarioId,
        characters: [
          {
            character_id: testCharacterId,
            instrument_id: testInstrumentId,
            psychometric_score: 0.72,
          },
        ],
      };

      const response = await fetch(`${BASE_URL}/api/mpn/generate-music`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(musicRequest),
      });

      const data = await response.json();

      console.log('Playback Config Verification:', {
        config: data.playback_config,
      });

      expect(data.playback_config).toBeDefined();
      expect(data.playback_config.tempo).toBeGreaterThan(0);
      expect(data.playback_config.instruments).toBeDefined();

      console.log('✓ Playback configuration valid');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle non-existent scenario gracefully', async () => {
      const response = await fetch(
        `${BASE_URL}/api/mpn/scenarios/nonexistent-id`,
        {
          method: 'GET',
        }
      );

      const data = await response.json();

      console.log('Non-existent Scenario Response:', {
        status: response.status,
        error: data.error,
      });

      expect(response.status).toBe(404);
      expect(data.error).toBeDefined();

      console.log('✓ 404 handling working correctly');
    });

    it('should handle malformed JSON gracefully', async () => {
      const response = await fetch(`${BASE_URL}/api/mpn/import-scenario`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: 'invalid-json{{{',
      });

      const data = await response.json().catch(() => ({}));

      console.log('Malformed JSON Response:', {
        status: response.status,
        data,
      });

      expect(response.status).toBe(400);

      console.log('✓ Malformed JSON handled gracefully');
    });

    it('should handle missing required fields', async () => {
      const incompleteRequest = {
        scenario_name: 'Test',
        // Missing characters field
      };

      const response = await fetch(`${BASE_URL}/api/mpn/import-scenario`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(incompleteRequest),
      });

      const data = await response.json();

      console.log('Missing Fields Response:', {
        status: response.status,
        error: data.error,
      });

      expect(response.status).toBe(400);
      expect(data.error).toBeDefined();

      console.log('✓ Required field validation working');
    });
  });

  afterAll(async () => {
    // Cleanup: Delete test scenario if created
    if (testScenarioId) {
      console.log('\nCleaning up test data...');
      const response = await fetch(
        `${BASE_URL}/api/mpn/scenarios/${testScenarioId}`,
        {
          method: 'DELETE',
        }
      );
      console.log('Cleanup status:', response.status);
    }
  });
});

/**
 * Test Results Summary
 *
 * Expected Outcomes:
 * 1. All endpoints should exist (not 404)
 * 2. Valid requests should return 200 OK
 * 3. Invalid requests should return appropriate error codes (400, 409, 404)
 * 4. Error messages should be descriptive
 * 5. Response formats should match API contract
 *
 * Critical Issues to Document:
 * - Missing endpoints (404 errors)
 * - Incorrect response formats
 * - Missing validation
 * - Poor error messages
 * - Data inconsistencies
 */
