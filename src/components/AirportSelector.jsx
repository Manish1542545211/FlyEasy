import { useState, useRef, useEffect, useMemo } from 'react';
import Icon from './icons/Icon.jsx';
import { INDIAN_AIRPORTS, searchAirports, getAirportByCode } from '../data/airports.js';

/**
 * Searchable Indian Airport / City Selector.
 *
 * Allows users to search broad Indian domestic airports by:
 * - City name (e.g., "Delhi", "Bengaluru", "Mumbai")
 * - Airport name (e.g., "Indira Gandhi", "Kempegowda")
 * - IATA code (e.g., "DEL", "BLR", "BOM")
 * - State/region (e.g., "Karnataka", "Maharashtra", "Kerala")
 *
 * Features:
 * - Clean searchable dropdown (no giant plain <select>)
 * - Keyboard navigation (Up/Down/Enter/Escape)
 * - Highlights active and matching items
 * - Displays clear airport code, city, full airport name, and state
 * - Prevents selecting the same origin and destination
 */
export function AirportSelector({
  id,
  name,
  label,
  icon = 'plane',
  value = '',
  onChange,
  otherValue = '',
  placeholder = 'Search city, airport or code',
  required = true,
  hasError = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const selectedAirport = useMemo(() => getAirportByCode(value), [value]);

  // Filtered airports based on current user query
  const matchingAirports = useMemo(() => {
    if (!query.trim()) {
      return INDIAN_AIRPORTS;
    }
    return searchAirports(query);
  }, [query]);

  // Reset highlight index when matches change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [matchingAirports]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setIsSearching(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSelect(airport) {
    if (!airport) return;
    if (otherValue && airport.code === otherValue.toUpperCase()) {
      // Don't select if same as opposite field
      return;
    }
    onChange?.(airport.code);
    setIsOpen(false);
    setIsSearching(false);
    setQuery('');
  }

  function handleInputChange(e) {
    const nextVal = e.target.value;
    setQuery(nextVal);
    setIsSearching(true);
    setIsOpen(true);

    // If exact 3-letter IATA match typed or set via test change event
    const upper = nextVal.trim().toUpperCase();
    if (
      upper.length === 3 &&
      getAirportByCode(upper) &&
      (!otherValue || upper !== otherValue.toUpperCase())
    ) {
      onChange?.(upper);
    }
  }

  function handleInputFocus() {
    setIsOpen(true);
  }

  function handleKeyDown(e) {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < matchingAirports.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : Math.max(0, matchingAirports.length - 1)
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = matchingAirports[highlightedIndex];
      if (current) {
        handleSelect(current);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setIsSearching(false);
      setQuery('');
    }
  }

  function handleClear(e) {
    e.stopPropagation();
    onChange?.('');
    setQuery('');
    setIsSearching(true);
    setIsOpen(true);
    inputRef.current?.focus();
  }

  // Display value for input:
  // While user is actively typing, show their query string.
  // When idle, show the selected airport IATA code (or empty).
  const inputValue = isSearching ? query : (selectedAirport ? selectedAirport.code : '');

  return (
    <div
      ref={containerRef}
      className={`airport-selector-pod route-field ${name} ${isOpen ? 'is-open' : ''} ${hasError ? 'has-error' : ''}`}
    >
      <label htmlFor={id} className="airport-selector-label">
        <Icon name={icon} className="field-icon" size={15} />
        <span>{label}</span>
        {selectedAirport && (
          <span className="iata-pill" title={`${selectedAirport.city} (${selectedAirport.code})`}>
            {selectedAirport.code}
          </span>
        )}
      </label>

      <div className="airport-input-shell">
        <input
          ref={inputRef}
          type="text"
          id={id}
          name={name}
          role="combobox"
          aria-label={label}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          autoComplete="off"
          required={required}
          className="form-control route-select airport-search-input"
          placeholder={selectedAirport ? `${selectedAirport.city} (${selectedAirport.code})` : placeholder}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
        />

        <div className="input-action-icons">
          {inputValue && (
            <button
              type="button"
              className="airport-clear-btn"
              title="Clear selection"
              aria-label="Clear selection"
              onClick={handleClear}
            >
              ×
            </button>
          )}
          <span className="airport-dropdown-arrow" onClick={() => setIsOpen(!isOpen)}>
            <Icon name="chevronDown" size={14} />
          </span>
        </div>
      </div>

      {/* Selected airport metadata display */}
      {selectedAirport && !isSearching && (
        <div className="airport-meta-line" title={selectedAirport.name}>
          <span className="airport-city-name">{selectedAirport.city}</span>
          <span className="airport-meta-separator">•</span>
          <span className="airport-full-name">{selectedAirport.name}</span>
        </div>
      )}

      {/* Searchable Dropdown Listbox */}
      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`${label} airport options`}
          className="airport-dropdown-panel glass-panel animate-fade-in"
          ref={listRef}
        >
          <div className="dropdown-panel-header">
            <span className="dropdown-header-title">
              {query.trim()
                ? `Matching Indian Airports (${matchingAirports.length})`
                : 'Select Indian Domestic Airport'}
            </span>
            <span className="dropdown-india-tag">
              <span className="in-flag">🇮🇳</span> India Only
            </span>
          </div>

          <div className="airport-options-list">
            {matchingAirports.length === 0 ? (
              <div className="no-airports-found">
                <Icon name="searchX" size={20} />
                <span>No Indian airports match &ldquo;{query}&rdquo;</span>
                <small>Try searching by city (e.g., Delhi), airport name, or 3-letter IATA code.</small>
              </div>
            ) : (
              matchingAirports.map((airport, index) => {
                const isSelected = airport.code === value;
                const isOpposite = otherValue && airport.code === otherValue.toUpperCase();
                const isHighlighted = index === highlightedIndex;

                return (
                  <div
                    key={airport.code}
                    role="option"
                    id={`${id}-opt-${airport.code}`}
                    aria-selected={isSelected}
                    aria-disabled={isOpposite}
                    className={`airport-option-item ${isSelected ? 'selected' : ''} ${
                      isHighlighted ? 'highlighted' : ''
                    } ${isOpposite ? 'disabled-opposite' : ''}`}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => {
                      if (!isOpposite) handleSelect(airport);
                    }}
                  >
                    <div className="airport-option-left">
                      <span className="airport-code-badge">{airport.code}</span>
                      <div className="airport-option-names">
                        <div className="airport-city-row">
                          <strong className="city-text">{airport.city}</strong>
                          {airport.state && (
                            <span className="state-tag">{airport.state}</span>
                          )}
                        </div>
                        <span className="airport-official-name">{airport.name}</span>
                      </div>
                    </div>

                    <div className="airport-option-right">
                      {isSelected && (
                        <span className="selected-indicator">
                          <Icon name="check" size={14} /> Selected
                        </span>
                      )}
                      {isOpposite && (
                        <span className="opposite-indicator" title="Cannot select same origin and destination">
                          Already {name === 'from' ? 'Destination' : 'Origin'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AirportSelector;
