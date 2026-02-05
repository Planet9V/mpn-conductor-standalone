"use server";

import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Analyze Character Psychometrics
 * 
 * Uses AI to analyze a character's dialogue, actions, and arc from a script
 * to generate recommended McKenney-Lacan psychometric profiles.
 * 
 * POST /api/analyze-character-psychometrics
 * Body: { scriptContent: string, characterName: string, acts?: number }
 */

// Full psychometric profile interface (mirrors ProcessingWizard types)
interface DISCProfile {
    dominance: number;
    influence: number;
    steadiness: number;
    compliance: number;
}

interface OCEANProfile {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
}

interface DarkTriadProfile {
    machiavellianism: number;
    narcissism: number;
    psychopathy: number;
}

interface RSIProfile {
    real: number;
    symbolic: number;
    imaginary: number;
}

interface FullPsychometrics {
    disc: DISCProfile;
    ocean: OCEANProfile;
    darkTriad: DarkTriadProfile;
    rsi: RSIProfile;
    trauma: number;
    entropy: number;
}

interface AnalysisResult {
    characterName: string;
    recommended: FullPsychometrics;
    confidence: number;
    reasoning: string;
    arcEvolution?: {
        actIndex: number;
        psychometrics: FullPsychometrics;
        narrative: string;
    }[];
    keyTraits: string[];
    instrumentRecommendations: {
        family: string;
        primary: string;
        secondary: string;
        timbreNotes: string;
    };
}

// McKenney-Lacan analysis system prompt
const ANALYSIS_SYSTEM_PROMPT = `You are an expert in the McKenney-Lacan Psychometric Calculus framework for musical drama analysis.

Your expertise includes:
1. DISC Personality Assessment - Dominance (D), Influence (I), Steadiness (S), Compliance (C)
2. OCEAN/Big Five - Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism
3. Dark Triad Analysis - Machiavellianism, Narcissism, Psychopathy
4. Lacanian RSI Registers - Real (traumatic/raw), Symbolic (rule-governed), Imaginary (fantasy/ego)
5. Dynamic Parameters - Trauma coefficient (τ), Narrative Entropy (H)

When analyzing a character, consider:
- Their dialogue patterns reveal DISC and Extraversion traits
- Actions and decisions reveal Dark Triad and Conscientiousness
- Relationships with others reveal Agreeableness and RSI balance
- Character arc changes reveal Trauma and Entropy evolution
- Conflict responses reveal Dominance and Neuroticism

Provide numerical scores from 0.0 to 1.0 for each dimension, with reasoning.`;

// Extract character lines from script
function extractCharacterDialogue(script: string, characterName: string): string[] {
    const lines: string[] = [];
    const regex = new RegExp(`^${characterName}[:\\s]+(.+)`, 'gmi');
    let match;
    while ((match = regex.exec(script)) !== null) {
        lines.push(match[1].trim());
    }
    // Also match stage directions involving the character
    const actionRegex = new RegExp(`\\[.*?${characterName}.*?\\]`, 'gi');
    while ((match = actionRegex.exec(script)) !== null) {
        lines.push(`[ACTION: ${match[0]}]`);
    }
    return lines;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { scriptContent, characterName, acts = 3 } = body;

        if (!scriptContent || !characterName) {
            return NextResponse.json(
                { error: 'Missing required fields: scriptContent and characterName' },
                { status: 400 }
            );
        }

        // Extract character-specific content
        const characterLines = extractCharacterDialogue(scriptContent, characterName);

        if (characterLines.length === 0) {
            return NextResponse.json(
                { error: `No dialogue found for character: ${characterName}` },
                { status: 404 }
            );
        }

        // Check for OpenRouter API key
        const apiKey = process.env.OPENROUTER_API_KEY;
        if (!apiKey) {
            // Return heuristic-based defaults if no API key
            return NextResponse.json(generateHeuristicProfile(characterName, characterLines));
        }

        // Call OpenRouter for AI analysis
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': 'https://mpn-conductor.local',
                'X-Title': 'MPN Conductor - Character Analysis'
            },
            body: JSON.stringify({
                model: 'anthropic/claude-3.5-sonnet',
                messages: [
                    { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
                    {
                        role: 'user',
                        content: `Analyze the following character "${characterName}" from a dramatic script.

Character's dialogue and actions (${characterLines.length} instances):
${characterLines.slice(0, 50).join('\n')}

Provide a JSON response with:
1. "recommended" - Full psychometric profile (disc, ocean, darkTriad, rsi, trauma, entropy)
2. "confidence" - 0-1 confidence score for your analysis
3. "reasoning" - Brief explanation of key factors
4. "keyTraits" - Array of 3-5 dominant traits
5. "arcEvolution" - Array of ${acts} objects showing how the character changes across acts
6. "instrumentRecommendations" - { family, primary, secondary, timbreNotes }

Return ONLY valid JSON, no markdown.`
                    }
                ],
                temperature: 0.7,
                max_tokens: 2000
            })
        });

        if (!response.ok) {
            console.error('OpenRouter API error:', response.statusText);
            return NextResponse.json(generateHeuristicProfile(characterName, characterLines));
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        try {
            const parsed = JSON.parse(content);
            return NextResponse.json({
                ...parsed,
                characterName,
                dialogueCount: characterLines.length,
                analysisMethod: 'ai'
            });
        } catch (parseError) {
            console.error('Failed to parse AI response:', parseError);
            return NextResponse.json(generateHeuristicProfile(characterName, characterLines));
        }

    } catch (error) {
        console.error('Character analysis error:', error);
        return NextResponse.json(
            { error: 'Internal server error during character analysis' },
            { status: 500 }
        );
    }
}

// Heuristic-based profile generation (fallback when no API available)
function generateHeuristicProfile(characterName: string, lines: string[]): AnalysisResult {
    // Simple heuristics based on dialogue patterns
    const allText = lines.join(' ').toLowerCase();

    // Count indicator words
    const dominanceWords = (allText.match(/\b(must|shall|demand|order|command|now)\b/gi) || []).length;
    const influenceWords = (allText.match(/\b(please|together|share|joy|love|wonderful)\b/gi) || []).length;
    const steadinessWords = (allText.match(/\b(always|faithful|trust|steady|patient|wait)\b/gi) || []).length;
    const complianceWords = (allText.match(/\b(correct|proper|right|should|must|precise)\b/gi) || []).length;

    const darkWords = (allText.match(/\b(power|control|glory|fool|weak|pathetic|use|manipulate)\b/gi) || []).length;
    const traumaWords = (allText.match(/\b(pain|death|lost|fear|terror|blood|suffer)\b/gi) || []).length;

    const totalWords = lines.reduce((sum, l) => sum + l.split(' ').length, 0);
    const normalize = (count: number) => Math.min(1, count / (totalWords * 0.02) + 0.3);

    const disc: DISCProfile = {
        dominance: normalize(dominanceWords),
        influence: normalize(influenceWords),
        steadiness: normalize(steadinessWords),
        compliance: normalize(complianceWords)
    };

    const ocean: OCEANProfile = {
        openness: 0.5,
        conscientiousness: normalize(complianceWords),
        extraversion: normalize(influenceWords),
        agreeableness: normalize(steadinessWords),
        neuroticism: normalize(traumaWords)
    };

    const darkTriad: DarkTriadProfile = {
        machiavellianism: normalize(darkWords * 0.5),
        narcissism: normalize(dominanceWords * 0.4),
        psychopathy: normalize(darkWords * 0.3)
    };

    const rsi: RSIProfile = {
        real: normalize(traumaWords),
        symbolic: normalize(complianceWords),
        imaginary: normalize(influenceWords)
    };

    const recommended: FullPsychometrics = {
        disc,
        ocean,
        darkTriad,
        rsi,
        trauma: normalize(traumaWords),
        entropy: Math.random() * 0.3 + 0.2
    };

    // Determine instrument recommendations based on dominant DISC
    const discMax = Object.entries(disc).reduce((a, b) => a[1] > b[1] ? a : b);
    const instrumentMap: Record<string, { family: string; primary: string; secondary: string }> = {
        dominance: { family: 'brass', primary: 'french_horn', secondary: 'trumpet' },
        influence: { family: 'woodwinds', primary: 'flute', secondary: 'clarinet' },
        steadiness: { family: 'strings', primary: 'cello', secondary: 'viola' },
        compliance: { family: 'keyboard', primary: 'piano', secondary: 'harpsichord' }
    };

    const instRec = instrumentMap[discMax[0]] || instrumentMap.steadiness;

    return {
        characterName,
        recommended,
        confidence: 0.65,
        reasoning: `Heuristic analysis based on ${lines.length} dialogue instances. Primary trait: ${discMax[0]} (${discMax[1].toFixed(2)}).`,
        keyTraits: [discMax[0], 'analytical', 'dramatic'],
        arcEvolution: [
            { actIndex: 1, psychometrics: recommended, narrative: 'Introduction' },
            { actIndex: 2, psychometrics: { ...recommended, trauma: recommended.trauma * 1.2 }, narrative: 'Rising action' },
            { actIndex: 3, psychometrics: { ...recommended, entropy: recommended.entropy * 1.3 }, narrative: 'Resolution' }
        ],
        instrumentRecommendations: {
            ...instRec,
            timbreNotes: darkTriad.narcissism > 0.5 ? 'Bright, prominent' : 'Warm, blended'
        }
    };
}
