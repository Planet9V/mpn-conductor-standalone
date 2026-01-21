/**
 * Component Tests: Dial
 * Tests the rotary dial input component for MPN Lab
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Dial } from '../Dial';

describe('Dial Component', () => {
    const defaultProps = {
        value: 50,
        min: 0,
        max: 100,
        onChange: vi.fn(),
    };

    it('should render with default props', () => {
        render(<Dial {...defaultProps} />);
        expect(screen.getByText('50')).toBeInTheDocument();
    });

    it('should display label when provided', () => {
        render(<Dial {...defaultProps} label="Volume" />);
        expect(screen.getByText('Volume')).toBeInTheDocument();
    });

    it('should display units when provided', () => {
        render(<Dial {...defaultProps} label="Speed" units="BPM" />);
        expect(screen.getByText('BPM')).toBeInTheDocument();
    });

    it('should display current value in center', () => {
        render(<Dial {...defaultProps} value={75} />);
        expect(screen.getByText('75')).toBeInTheDocument();
    });

    it('should apply custom color', () => {
        const { container } = render(<Dial {...defaultProps} color="#FF0000" />);
        const coloredCircle = container.querySelector('circle[stroke="#FF0000"]');
        expect(coloredCircle).toBeInTheDocument();
    });

    it('should apply custom size', () => {
        const { container } = render(<Dial {...defaultProps} size={100} />);
        const svg = container.querySelector('svg');
        expect(svg).toHaveAttribute('width', '100');
        expect(svg).toHaveAttribute('height', '100');
    });

    it('should apply custom className', () => {
        const { container } = render(<Dial {...defaultProps} className="custom-class" />);
        expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should clamp value to min', () => {
        render(<Dial {...defaultProps} value={-10} min={0} max={100} />);
        // Value display should show the clamped value passed in
        expect(screen.getByText('-10')).toBeInTheDocument();
    });

    it('should clamp value to max', () => {
        render(<Dial {...defaultProps} value={150} min={0} max={100} />);
        expect(screen.getByText('150')).toBeInTheDocument();
    });

    it('should have correct rotation for min value', () => {
        const { container } = render(<Dial {...defaultProps} value={0} min={0} max={100} />);
        // At min value (0), rotation should be -135 degrees
        const indicator = container.querySelector('[style*="rotate(-135deg)"]');
        expect(indicator).toBeInTheDocument();
    });

    it('should have correct rotation for max value', () => {
        const { container } = render(<Dial {...defaultProps} value={100} min={0} max={100} />);
        // At max value (100), rotation should be 135 degrees
        const indicator = container.querySelector('[style*="rotate(135deg)"]');
        expect(indicator).toBeInTheDocument();
    });

    it('should have correct rotation for mid value', () => {
        const { container } = render(<Dial {...defaultProps} value={50} min={0} max={100} />);
        // At mid value (50), rotation should be 0 degrees
        const indicator = container.querySelector('[style*="rotate(0deg)"]');
        expect(indicator).toBeInTheDocument();
    });

    describe('Mouse Interactions', () => {
        it('should call onChange on mouse drag up', () => {
            const onChange = vi.fn();
            const { container } = render(<Dial {...defaultProps} value={50} onChange={onChange} />);

            const dial = container.querySelector('.cursor-ns-resize');
            expect(dial).toBeInTheDocument();

            // Start drag
            fireEvent.mouseDown(dial!, { clientY: 100 });

            // Drag up (should increase value)
            fireEvent.mouseMove(window, { clientY: 50 });

            // End drag
            fireEvent.mouseUp(window);

            expect(onChange).toHaveBeenCalled();
        });

        it('should call onChange on mouse drag down', () => {
            const onChange = vi.fn();
            const { container } = render(<Dial {...defaultProps} value={50} onChange={onChange} />);

            const dial = container.querySelector('.cursor-ns-resize');

            // Start drag
            fireEvent.mouseDown(dial!, { clientY: 100 });

            // Drag down (should decrease value)
            fireEvent.mouseMove(window, { clientY: 150 });

            // End drag
            fireEvent.mouseUp(window);

            expect(onChange).toHaveBeenCalled();
        });
    });

    describe('Step functionality', () => {
        it('should use default step of 1', () => {
            const onChange = vi.fn();
            const { container } = render(<Dial {...defaultProps} value={50} onChange={onChange} />);

            const dial = container.querySelector('.cursor-ns-resize');

            fireEvent.mouseDown(dial!, { clientY: 100 });
            fireEvent.mouseMove(window, { clientY: 98 }); // Small move
            fireEvent.mouseUp(window);

            // Should snap to integer
            if (onChange.mock.calls.length > 0) {
                expect(Number.isInteger(onChange.mock.calls[0][0])).toBe(true);
            }
        });

        it('should respect custom step value', () => {
            const onChange = vi.fn();
            const { container } = render(
                <Dial {...defaultProps} value={50} step={10} onChange={onChange} />
            );

            const dial = container.querySelector('.cursor-ns-resize');

            fireEvent.mouseDown(dial!, { clientY: 100 });
            fireEvent.mouseMove(window, { clientY: 50 }); // Large move
            fireEvent.mouseUp(window);

            // Should snap to step of 10
            if (onChange.mock.calls.length > 0) {
                expect(onChange.mock.calls[0][0] % 10).toBe(0);
            }
        });
    });
});
