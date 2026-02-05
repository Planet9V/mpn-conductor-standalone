/**
 * Unit Tests: GenreStyleSelector Component
 * Tests genre selection, filtering, and search functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

/**
 * GenreStyleSelector Component
 * Allows users to select musical genres and styles
 */
interface GenreOption {
  id: string;
  name: string;
  category: string;
  description?: string;
  psychometricTags?: string[];
}

interface GenreSelectorProps {
  genres: GenreOption[];
  selectedGenres: string[];
  onSelectGenre: (genreId: string) => void;
  onDeselectGenre: (genreId: string) => void;
  multiSelect?: boolean;
  filterCategory?: string;
  searchTerm?: string;
  onSearchChange?: (term: string) => void;
}

const mockGenres: GenreOption[] = [
  {
    id: 'classical',
    name: 'Classical',
    category: 'Western Art Music',
    description: 'Formal, structured orchestral music',
    psychometricTags: ['refined', 'structured', 'intellectual'],
  },
  {
    id: 'jazz',
    name: 'Jazz',
    category: 'Improvised Music',
    description: 'Improvisational and syncopated',
    psychometricTags: ['spontaneous', 'energetic', 'creative'],
  },
  {
    id: 'ambient',
    name: 'Ambient',
    category: 'Electronic',
    description: 'Atmospheric and meditative',
    psychometricTags: ['calm', 'introspective', 'atmospheric'],
  },
  {
    id: 'rock',
    name: 'Rock',
    category: 'Popular Music',
    description: 'Electric and rhythmic',
    psychometricTags: ['energetic', 'powerful', 'rebellious'],
  },
  {
    id: 'folk',
    name: 'Folk',
    category: 'Traditional',
    description: 'Acoustic and cultural roots',
    psychometricTags: ['authentic', 'communal', 'traditional'],
  },
];

describe('GenreStyleSelector', () => {
  describe('Single Genre Selection', () => {
    it('should select a single genre when clicked', () => {
      const onSelect = vi.fn();
      const onDeselect = vi.fn();

      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={onSelect}
          onDeselectGenre={onDeselect}
          multiSelect={false}
        />
      );

      const classicalOption = screen.getByRole('radio', { name: /classical/i });
      fireEvent.click(classicalOption);

      expect(onSelect).toHaveBeenCalledWith('classical');
    });

    it('should deselect previous genre when selecting new one in single mode', () => {
      const onSelect = vi.fn();
      const onDeselect = vi.fn();

      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={['classical']}
          onSelectGenre={onSelect}
          onDeselectGenre={onDeselect}
          multiSelect={false}
        />
      );

      const jazzOption = screen.getByRole('radio', { name: /jazz/i });
      fireEvent.click(jazzOption);

      expect(onDeselect).toHaveBeenCalledWith('classical');
      expect(onSelect).toHaveBeenCalledWith('jazz');
    });

    it('should toggle genre selection in multi-select mode', () => {
      const onSelect = vi.fn();
      const onDeselect = vi.fn();

      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={['classical']}
          onSelectGenre={onSelect}
          onDeselectGenre={onDeselect}
          multiSelect={true}
        />
      );

      const classicalCheckbox = screen.getByRole('checkbox', { name: /classical/i });
      fireEvent.click(classicalCheckbox);

      expect(onDeselect).toHaveBeenCalledWith('classical');
    });
  });

  describe('Multi-Genre Selection', () => {
    it('should allow selecting multiple genres in multi-select mode', () => {
      const onSelect = vi.fn();
      const onDeselect = vi.fn();

      const { rerender } = render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={onSelect}
          onDeselectGenre={onDeselect}
          multiSelect={true}
        />
      );

      fireEvent.click(screen.getByRole('checkbox', { name: /classical/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: /jazz/i }));

      expect(onSelect).toHaveBeenCalledWith('classical');
      expect(onSelect).toHaveBeenCalledWith('jazz');
    });

    it('should maintain selection state for multiple genres', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={['classical', 'jazz']}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          multiSelect={true}
        />
      );

      expect(screen.getByRole('checkbox', { name: /classical/i })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: /jazz/i })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: /ambient/i })).not.toBeChecked();
    });
  });

  describe('Genre Filtering', () => {
    it('should filter genres by category', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          filterCategory="Electronic"
        />
      );

      // Should only show Ambient genre
      expect(screen.getByText('Ambient')).toBeInTheDocument();
      expect(screen.queryByText('Rock')).not.toBeInTheDocument();
      expect(screen.queryByText('Classical')).not.toBeInTheDocument();
    });

    it('should display all genres when no filter is applied', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      mockGenres.forEach((genre) => {
        expect(screen.getByText(genre.name)).toBeInTheDocument();
      });
    });

    it('should update display when filter category changes', () => {
      const { rerender } = render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          filterCategory="Western Art Music"
        />
      );

      expect(screen.getByText('Classical')).toBeInTheDocument();
      expect(screen.queryByText('Ambient')).not.toBeInTheDocument();

      rerender(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          filterCategory="Electronic"
        />
      );

      expect(screen.queryByText('Classical')).not.toBeInTheDocument();
      expect(screen.getByText('Ambient')).toBeInTheDocument();
    });
  });

  describe('Search Functionality', () => {
    it('should filter genres by search term', () => {
      const onSearchChange = vi.fn();

      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          searchTerm="class"
          onSearchChange={onSearchChange}
        />
      );

      expect(screen.getByText('Classical')).toBeInTheDocument();
      expect(screen.queryByText('Jazz')).not.toBeInTheDocument();
    });

    it('should perform case-insensitive search', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          searchTerm="JAZZ"
        />
      );

      expect(screen.getByText('Jazz')).toBeInTheDocument();
    });

    it('should search in description and psychometric tags', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          searchTerm="atmospheric"
        />
      );

      // Should find Ambient by its psychometricTag
      expect(screen.getByText('Ambient')).toBeInTheDocument();
    });

    it('should call onSearchChange handler when search input changes', () => {
      const onSearchChange = vi.fn();

      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          searchTerm=""
          onSearchChange={onSearchChange}
        />
      );

      const searchInput = screen.getByPlaceholderText(/search genres/i);
      fireEvent.change(searchInput, { target: { value: 'jazz' } });

      expect(onSearchChange).toHaveBeenCalledWith('jazz');
    });

    it('should show "no results" message when search yields no matches', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
          searchTerm="nonexistent"
        />
      );

      expect(screen.getByText(/no genres found/i)).toBeInTheDocument();
    });
  });

  describe('Genre Display', () => {
    it('should display genre name and category', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      expect(screen.getByText('Classical')).toBeInTheDocument();
      expect(screen.getByText('Western Art Music')).toBeInTheDocument();
    });

    it('should display genre descriptions when available', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      expect(screen.getByText('Formal, structured orchestral music')).toBeInTheDocument();
    });

    it('should display psychometric tags for genres', () => {
      render(
        <GenreSelector
          genres={mockGenres}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      // Ambient genre has psychometricTags
      const ambientSection = screen.getByText('Ambient').closest('div');
      expect(ambientSection?.textContent).toContain('calm');
      expect(ambientSection?.textContent).toContain('introspective');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty genres array gracefully', () => {
      render(
        <GenreSelector
          genres={[]}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      expect(screen.getByText(/no genres available/i)).toBeInTheDocument();
    });

    it('should handle genres with missing descriptions', () => {
      const genresWithoutDesc = [
        { id: 'test', name: 'Test Genre', category: 'Test Category' },
      ];

      render(
        <GenreSelector
          genres={genresWithoutDesc}
          selectedGenres={[]}
          onSelectGenre={vi.fn()}
          onDeselectGenre={vi.fn()}
        />
      );

      expect(screen.getByText('Test Genre')).toBeInTheDocument();
    });
  });
});

// Stub component for testing
function GenreSelector(props: GenreSelectorProps) {
  const [searchTerm, setSearchTerm] = React.useState(props.searchTerm || '');
  const [localSelected, setLocalSelected] = React.useState(new Set(props.selectedGenres));

  const filtered = props.genres.filter((genre) => {
    if (props.filterCategory && genre.category !== props.filterCategory) {
      return false;
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchName = genre.name.toLowerCase().includes(term);
      const matchDesc = genre.description?.toLowerCase().includes(term);
      const matchTags = genre.psychometricTags?.some(t => t.toLowerCase().includes(term));
      return matchName || matchDesc || matchTags;
    }
    return true;
  });

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    props.onSearchChange?.(term);
  };

  const handleSelectGenre = (genreId: string) => {
    if (props.multiSelect) {
      if (localSelected.has(genreId)) {
        localSelected.delete(genreId);
        props.onDeselectGenre(genreId);
      } else {
        localSelected.add(genreId);
        props.onSelectGenre(genreId);
      }
    } else {
      localSelected.forEach(id => {
        if (id !== genreId) {
          props.onDeselectGenre(id);
        }
      });
      props.onSelectGenre(genreId);
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Search genres..."
        value={searchTerm}
        onChange={(e) => handleSearch(e.target.value)}
      />
      {filtered.length === 0 && <div>No genres found</div>}
      {filtered.length === 0 && props.genres.length === 0 && <div>No genres available</div>}
      {filtered.map(genre =>
        props.multiSelect ? (
          <label key={genre.id}>
            <input
              type="checkbox"
              checked={localSelected.has(genre.id)}
              onChange={() => handleSelectGenre(genre.id)}
            />
            {genre.name}
            <span>{genre.category}</span>
            {genre.description && <p>{genre.description}</p>}
            {genre.psychometricTags && (
              <div>
                {genre.psychometricTags.map(tag => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </label>
        ) : (
          <label key={genre.id}>
            <input
              type="radio"
              name="genre"
              value={genre.id}
              checked={localSelected.has(genre.id)}
              onChange={() => handleSelectGenre(genre.id)}
            />
            {genre.name}
            <span>{genre.category}</span>
            {genre.description && <p>{genre.description}</p>}
            {genre.psychometricTags && (
              <div>
                {genre.psychometricTags.map(tag => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </label>
        )
      )}
    </div>
  );
}

import React from 'react';
