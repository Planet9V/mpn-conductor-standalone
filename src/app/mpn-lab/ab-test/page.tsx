'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';

/**
 * A/B Testing Interface for v1 vs v2 Generation
 * allows blind or open comparison of audio models.
 */
export default function ABTestPage() {
    const [isPlaying, setIsPlaying] = useState<string | null>(null);
    const [ratings, setRatings] = useState<{ A: number, B: number }>({ A: 5, B: 5 });
    const [revealed, setRevealed] = useState(false);

    // Mock data - in real app, fetch from API
    const sampleA = { type: 'v1', url: '/samples/v1_test.wav', label: 'Rule-Based (v1)' };
    const sampleB = { type: 'v2', url: '/samples/v2_test.wav', label: 'MusicGen AI (v2)' };

    // Randomize assignment for blind test
    const [assignment] = useState(() => Math.random() > 0.5 ? { left: sampleA, right: sampleB } : { left: sampleB, right: sampleA });

    const handlePlay = (side: 'left' | 'right') => {
        // Stop others
        setIsPlaying(side);
        // Logic to trigger audio playback would go here
        console.log(`Playing ${side}: ${assignment[side].url}`);
    };

    return (
        <div className="container mx-auto p-6 max-w-4xl">
            <h1 className="text-3xl font-bold mb-6">Psychoscore Model Comparison (A/B Test)</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Model A */}
                {/* Model A */}
                <Card className="border-blue-200 bg-blue-50/20">
                    <CardHeader>
                        <CardTitle>Model A</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="h-32 bg-gray-900 rounded-lg flex items-center justify-center">
                            <Button
                                variant={isPlaying === 'left' ? "destructive" : "default"}
                                onClick={() => handlePlay('left')}
                                className="w-16 h-16 rounded-full text-2xl"
                            >
                                {isPlaying === 'left' ? '❚❚' : '▶'}
                            </Button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Musicality Rating: {ratings.A}/10</label>
                            <Slider
                                value={[ratings.A]}
                                max={10}
                                step={1}
                                onValueChange={(v) => setRatings({ ...ratings, A: v[0] })}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Model B */}
                {/* Model B */}
                <Card className="border-purple-200 bg-purple-50/20">
                    <CardHeader>
                        <CardTitle>Model B</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="h-32 bg-gray-900 rounded-lg flex items-center justify-center">
                            <Button
                                variant={isPlaying === 'right' ? "destructive" : "default"}
                                onClick={() => handlePlay('right')}
                                className="w-16 h-16 rounded-full text-2xl"
                            >
                                {isPlaying === 'right' ? '❚❚' : '▶'}
                            </Button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Musicality Rating: {ratings.B}/10</label>
                            <Slider
                                value={[ratings.B]}
                                max={10}
                                step={1}
                                onValueChange={(v) => setRatings({ ...ratings, B: v[0] })}
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="flex justify-center space-x-4">
                <Button onClick={() => setRevealed(true)} size="lg" variant="outline">
                    Reveal Sources
                </Button>
                <Button size="lg">
                    Submit Ratings
                </Button>
            </div>

            {revealed && (
                <div className="mt-8 p-6 bg-slate-100 rounded-lg animate-in fade-in slide-in-from-bottom-4">
                    <h3 className="text-xl font-bold mb-4">Results</h3>
                    <div className="grid grid-cols-2 gap-4 text-center">
                        <div className="p-4 bg-white rounded shadow">
                            <div className="text-sm text-gray-500">Model A was</div>
                            <div className="text-xl font-bold text-blue-600">{assignment.left.label}</div>
                            <div className="text-2xl mt-2">{ratings.A > ratings.B ? '🏆 Winner' : ''}</div>
                        </div>
                        <div className="p-4 bg-white rounded shadow">
                            <div className="text-sm text-gray-500">Model B was</div>
                            <div className="text-xl font-bold text-purple-600">{assignment.right.label}</div>
                            <div className="text-2xl mt-2">{ratings.B > ratings.A ? '🏆 Winner' : ''}</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
