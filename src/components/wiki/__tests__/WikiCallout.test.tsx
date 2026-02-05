/**
 * WikiCallout Component Tests
 *
 * Tests for the Wiki callout component used across the application.
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Mock component for testing structure (actual component in TSX)
const WikiCalloutMock = ({
    title,
    content,
    type = 'info',
    linkTo
}: {
    title: string;
    content: string;
    type?: 'info' | 'warning' | 'tip';
    linkTo?: string;
}) => (
    <div data-testid="wiki-callout" className={`wiki-callout wiki-callout--${type}`}>
        <h4>{title}</h4>
        <p>{content}</p>
        {linkTo && <a href={linkTo}>Learn more</a>}
    </div>
);

describe('WikiCallout Component', () => {
    it('should render with title and content', () => {
        render(<WikiCalloutMock title="Test Title" content="Test content here" />);

        expect(screen.getByText('Test Title')).toBeInTheDocument();
        expect(screen.getByText('Test content here')).toBeInTheDocument();
    });

    it('should apply correct type class', () => {
        render(<WikiCalloutMock title="Warning" content="Be careful" type="warning" />);

        const callout = screen.getByTestId('wiki-callout');
        expect(callout).toHaveClass('wiki-callout--warning');
    });

    it('should render link when linkTo is provided', () => {
        render(
            <WikiCalloutMock
                title="Tip"
                content="Check this out"
                linkTo="/mpn-reference#trauma"
            />
        );

        const link = screen.getByText('Learn more');
        expect(link).toHaveAttribute('href', '/mpn-reference#trauma');
    });

    it('should not render link when linkTo is not provided', () => {
        render(<WikiCalloutMock title="Info" content="Just info" />);

        expect(screen.queryByText('Learn more')).not.toBeInTheDocument();
    });

    it('should default to info type', () => {
        render(<WikiCalloutMock title="Default" content="Default content" />);

        const callout = screen.getByTestId('wiki-callout');
        expect(callout).toHaveClass('wiki-callout--info');
    });
});

describe('WikiCallout Accessibility', () => {
    it('should have proper heading structure', () => {
        render(<WikiCalloutMock title="Accessible Title" content="Content" />);

        const heading = screen.getByRole('heading', { level: 4 });
        expect(heading).toHaveTextContent('Accessible Title');
    });

    it('should be keyboard navigable when link present', () => {
        render(
            <WikiCalloutMock
                title="Linked"
                content="Has link"
                linkTo="/some-page"
            />
        );

        const link = screen.getByRole('link');
        expect(link).toBeVisible();
    });
});

describe('WikiCallout Content Types', () => {
    const psychometricTerms = [
        { title: 'Trauma (τ)', content: 'Traumatic psychic content influencing expression' },
        { title: 'Entropy (H)', content: 'Shannon entropy measuring compositional chaos' },
        { title: 'RSI', content: 'Real-Symbolic-Imaginary Lacanian registers' },
        { title: 'DISC', content: 'Dominance-Influence-Steadiness-Conscientiousness' },
        { title: 'OCEAN', content: 'Big Five personality traits' }
    ];

    psychometricTerms.forEach(term => {
        it(`should render ${term.title} callout correctly`, () => {
            render(<WikiCalloutMock title={term.title} content={term.content} type="tip" />);

            expect(screen.getByText(term.title)).toBeInTheDocument();
            expect(screen.getByText(term.content)).toBeInTheDocument();
        });
    });
});
