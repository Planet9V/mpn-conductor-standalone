/**
 * Component Tests: Slider
 * Tests the slider input component for MPN Lab
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Slider } from '../Slider';

describe('Slider Component', () => {
    const defaultProps = {
        value: 50,
        min: 0,
        max: 100,
        onChange: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should render with default props', () => {
        render(<Slider {...defaultProps} />);
        const input = screen.getByRole('slider');
        expect(input).toBeInTheDocument();
    });

    it('should display label when provided', () => {
        render(<Slider {...defaultProps} label="Volume" />);
        expect(screen.getByText('Volume')).toBeInTheDocument();
    });

    it('should display value with percentage when label is shown', () => {
        render(<Slider {...defaultProps} label="Volume" value={75} />);
        expect(screen.getByText('75%')).toBeInTheDocument();
    });

    it('should display left and right labels', () => {
        render(<Slider {...defaultProps} leftLabel="Low" rightLabel="High" />);
        expect(screen.getByText('Low')).toBeInTheDocument();
        expect(screen.getByText('High')).toBeInTheDocument();
    });

    it('should call onChange when value changes', () => {
        const onChange = vi.fn();
        render(<Slider {...defaultProps} onChange={onChange} />);

        const input = screen.getByRole('slider');
        fireEvent.change(input, { target: { value: '75' } });

        expect(onChange).toHaveBeenCalledWith(75);
    });

    it('should have correct min and max attributes', () => {
        render(<Slider {...defaultProps} min={10} max={90} />);

        const input = screen.getByRole('slider');
        expect(input).toHaveAttribute('min', '10');
        expect(input).toHaveAttribute('max', '90');
    });

    it('should have correct step attribute', () => {
        render(<Slider {...defaultProps} step={5} />);

        const input = screen.getByRole('slider');
        expect(input).toHaveAttribute('step', '5');
    });

    it('should apply custom className', () => {
        const { container } = render(<Slider {...defaultProps} className="custom-class" />);
        expect(container.firstChild).toHaveClass('custom-class');
    });

    describe('Color variants', () => {
        it('should apply purple gradient by default', () => {
            const { container } = render(<Slider {...defaultProps} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveClass('from-purple-600');
            expect(fill).toHaveClass('to-fuchsia-400');
        });

        it('should apply cyan gradient', () => {
            const { container } = render(<Slider {...defaultProps} color="cyan" />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveClass('from-cyan-600');
            expect(fill).toHaveClass('to-blue-400');
        });

        it('should apply amber gradient', () => {
            const { container } = render(<Slider {...defaultProps} color="amber" />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveClass('from-amber-600');
            expect(fill).toHaveClass('to-yellow-400');
        });

        it('should apply mixed gradient', () => {
            const { container } = render(<Slider {...defaultProps} color="mixed" />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveClass('from-indigo-500');
            expect(fill).toHaveClass('via-purple-500');
            expect(fill).toHaveClass('to-pink-500');
        });
    });

    describe('Fill width calculation', () => {
        it('should have 0% fill at min value', () => {
            const { container } = render(<Slider {...defaultProps} value={0} min={0} max={100} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveStyle({ width: '0%' });
        });

        it('should have 100% fill at max value', () => {
            const { container } = render(<Slider {...defaultProps} value={100} min={0} max={100} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveStyle({ width: '100%' });
        });

        it('should have 50% fill at mid value', () => {
            const { container } = render(<Slider {...defaultProps} value={50} min={0} max={100} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveStyle({ width: '50%' });
        });

        it('should calculate percentage correctly with custom range', () => {
            const { container } = render(<Slider {...defaultProps} value={30} min={20} max={40} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            // (30-20)/(40-20) = 10/20 = 50%
            expect(fill).toHaveStyle({ width: '50%' });
        });

        it('should clamp to 0% for values below min', () => {
            const { container } = render(<Slider {...defaultProps} value={-10} min={0} max={100} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveStyle({ width: '0%' });
        });

        it('should clamp to 100% for values above max', () => {
            const { container } = render(<Slider {...defaultProps} value={150} min={0} max={100} />);
            const fill = container.querySelector('.bg-gradient-to-r');
            expect(fill).toHaveStyle({ width: '100%' });
        });
    });

    describe('Accessibility', () => {
        it('should have accessible slider role', () => {
            render(<Slider {...defaultProps} />);
            expect(screen.getByRole('slider')).toBeInTheDocument();
        });

        it('should have correct value attribute', () => {
            render(<Slider {...defaultProps} value={75} />);
            const input = screen.getByRole('slider');
            expect(input).toHaveValue('75');
        });
    });
});
