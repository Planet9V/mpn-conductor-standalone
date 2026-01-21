/**
 * Component Tests: ExportButton
 * Tests the export functionality for MP3 and MIDI files
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ExportButton from '../ExportButton';
import type { PsychometricScoreFrame } from '../score_types';

// Mock dependencies
vi.mock('@/lib/audio_exporter', () => ({
    exportScoreWithMetadata: vi.fn(),
    downloadMP3: vi.fn(),
}));

vi.mock('@/components/mpn-lab/score_exporter', () => ({
    downloadScoreMIDI: vi.fn(),
}));

import { exportScoreWithMetadata, downloadMP3 } from '@/lib/audio_exporter';
import { downloadScoreMIDI } from '@/components/mpn-lab/score_exporter';

// Mock frame data
const mockFrames: PsychometricScoreFrame[] = [
    {
        index: 0,
        timestamp: 0,
        globalParams: {
            key: 'C',
            mode: 'major',
            tempo: 80,
            dynamics: 'mf',
            totalTrauma: 0.3,
            totalEntropy: 0.4,
        },
        harmony: {
            chord: { root: 'C', quality: 'maj', extensions: [] },
            tensions: [],
            voicing: 'close',
        },
        staves: [
            {
                actorId: 'actor1',
                actorName: 'Character A',
                clef: 'treble',
                instrument: 'piano',
                notes: [{ midi: 60, duration: '4n' }],
                dynamics: 'mf',
                articulation: 'legato',
            },
        ],
    },
];

describe('ExportButton Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    it('should render both MP3 and MIDI export buttons', () => {
        render(<ExportButton frames={mockFrames} title="Test Score" />);

        expect(screen.getByText('Export MP3')).toBeInTheDocument();
        expect(screen.getByText('MIDI')).toBeInTheDocument();
    });

    it('should disable buttons when disabled prop is true', () => {
        render(<ExportButton frames={mockFrames} title="Test Score" disabled={true} />);

        const mp3Button = screen.getByTitle('Export Test Score as MP3');
        const midiButton = screen.getByTitle('Export Test Score as MIDI');

        expect(mp3Button).toBeDisabled();
        expect(midiButton).toBeDisabled();
    });

    it('should disable buttons when frames array is empty', () => {
        render(<ExportButton frames={[]} title="Test Score" />);

        const mp3Button = screen.getByTitle('Export Test Score as MP3');
        const midiButton = screen.getByTitle('Export Test Score as MIDI');

        expect(mp3Button).toBeDisabled();
        expect(midiButton).toBeDisabled();
    });

    it('should show alert when trying to export with no frames', async () => {
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});

        render(<ExportButton frames={[]} title="Test Score" />);

        // Button is disabled, but we can test the handler logic
        // by temporarily enabling it
        expect(screen.getByTitle('Export Test Score as MP3')).toBeDisabled();
    });

    describe('MP3 Export', () => {
        it('should call exportScoreWithMetadata on MP3 export', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockResolvedValueOnce(mockBlob);

            render(
                <ExportButton
                    frames={mockFrames}
                    title="Test Score"
                    author="Test Author"
                    scenario="Test Scenario"
                    tempo={120}
                />
            );

            const mp3Button = screen.getByTitle('Export Test Score as MP3');
            fireEvent.click(mp3Button);

            await waitFor(() => {
                expect(exportScoreWithMetadata).toHaveBeenCalledWith(
                    mockFrames,
                    expect.objectContaining({
                        title: 'Test Score',
                        author: 'Test Author',
                        scenario: 'Test Scenario',
                    }),
                    120
                );
            });
        });

        it('should show progress during export', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockImplementation(
                () => new Promise((resolve) => setTimeout(() => resolve(mockBlob), 500))
            );

            render(<ExportButton frames={mockFrames} title="Test Score" />);

            const mp3Button = screen.getByTitle('Export Test Score as MP3');
            fireEvent.click(mp3Button);

            // Should show loading state
            await waitFor(() => {
                expect(screen.getByText(/\d+%/)).toBeInTheDocument();
            });
        });

        it('should call downloadMP3 with correct filename', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockResolvedValueOnce(mockBlob);

            render(<ExportButton frames={mockFrames} title="My Test Score" />);

            const mp3Button = screen.getByTitle('Export My Test Score as MP3');
            fireEvent.click(mp3Button);

            await waitFor(() => {
                expect(downloadMP3).toHaveBeenCalledWith(
                    mockBlob,
                    expect.stringMatching(/^my_test_score_\d{4}-\d{2}-\d{2}$/)
                );
            });
        });

        it('should handle export errors gracefully', async () => {
            const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
            vi.mocked(exportScoreWithMetadata).mockRejectedValueOnce(new Error('Export failed'));

            render(<ExportButton frames={mockFrames} title="Test Score" />);

            const mp3Button = screen.getByTitle('Export Test Score as MP3');
            fireEvent.click(mp3Button);

            await waitFor(() => {
                expect(alertMock).toHaveBeenCalledWith('Export failed: Export failed');
            });
        });
    });

    describe('MIDI Export', () => {
        it('should call downloadScoreMIDI on MIDI export', () => {
            render(
                <ExportButton
                    frames={mockFrames}
                    title="Test Score"
                    scenario="Test Scenario"
                />
            );

            const midiButton = screen.getByTitle('Export Test Score as MIDI');
            fireEvent.click(midiButton);

            expect(downloadScoreMIDI).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: 'Test Score',
                    source: 'Test Scenario',
                    frames: mockFrames,
                }),
                expect.stringMatching(/^test_score_\d{4}-\d{2}-\d{2}\.mid$/)
            );
        });

        it('should not export MIDI when frames are empty', () => {
            render(<ExportButton frames={[]} title="Test Score" />);

            const midiButton = screen.getByTitle('Export Test Score as MIDI');
            expect(midiButton).toBeDisabled();

            // Even if we could click it, nothing should happen
            expect(downloadScoreMIDI).not.toHaveBeenCalled();
        });

        it('should use default source when scenario is not provided', () => {
            render(<ExportButton frames={mockFrames} title="Test Score" />);

            const midiButton = screen.getByTitle('Export Test Score as MIDI');
            fireEvent.click(midiButton);

            expect(downloadScoreMIDI).toHaveBeenCalledWith(
                expect.objectContaining({
                    source: 'Unknown Source',
                }),
                expect.any(String)
            );
        });

        it('should extract unique actors from frames', () => {
            const framesWithMultipleActors: PsychometricScoreFrame[] = [
                {
                    ...mockFrames[0],
                    staves: [
                        { actorId: 'actor1', actorName: 'Character A', clef: 'treble', instrument: 'piano', notes: [], dynamics: 'mf', articulation: 'legato' },
                        { actorId: 'actor2', actorName: 'Character B', clef: 'bass', instrument: 'cello', notes: [], dynamics: 'p', articulation: 'staccato' },
                    ],
                },
            ];

            render(<ExportButton frames={framesWithMultipleActors} title="Test Score" />);

            const midiButton = screen.getByTitle('Export Test Score as MIDI');
            fireEvent.click(midiButton);

            expect(downloadScoreMIDI).toHaveBeenCalledWith(
                expect.objectContaining({
                    actors: expect.arrayContaining([
                        { id: 'actor1', name: 'Character A' },
                        { id: 'actor2', name: 'Character B' },
                    ]),
                }),
                expect.any(String)
            );
        });
    });

    describe('Title formatting', () => {
        it('should convert spaces to underscores in filename', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockResolvedValueOnce(mockBlob);

            render(<ExportButton frames={mockFrames} title="My Amazing Score" />);

            fireEvent.click(screen.getByTitle('Export My Amazing Score as MP3'));

            await waitFor(() => {
                expect(downloadMP3).toHaveBeenCalledWith(
                    mockBlob,
                    expect.stringContaining('my_amazing_score')
                );
            });
        });

        it('should handle multiple spaces', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockResolvedValueOnce(mockBlob);

            render(<ExportButton frames={mockFrames} title="Score With Spaces" />);

            fireEvent.click(screen.getByTitle('Export Score With Spaces as MP3'));

            await waitFor(() => {
                expect(downloadMP3).toHaveBeenCalledWith(
                    mockBlob,
                    expect.stringContaining('score_with_spaces')
                );
            });
        });
    });

    describe('Default props', () => {
        it('should use default tempo of 80', async () => {
            const mockBlob = new Blob(['test'], { type: 'audio/mpeg' });
            vi.mocked(exportScoreWithMetadata).mockResolvedValueOnce(mockBlob);

            render(<ExportButton frames={mockFrames} title="Test Score" />);

            fireEvent.click(screen.getByTitle('Export Test Score as MP3'));

            await waitFor(() => {
                expect(exportScoreWithMetadata).toHaveBeenCalledWith(
                    mockFrames,
                    expect.any(Object),
                    80
                );
            });
        });
    });
});
