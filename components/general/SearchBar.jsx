'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Search, Clock, TrendingUp, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { 
  searchProducts, 
  getSearchSuggestions, 
  getPopularSearches,
  saveSearchHistory,
  getSearchHistory,
  clearSearchHistory 
} from '@/lib/searchService';
import { NEEDS } from '@/lib/needs';

export default function SearchBar() {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [popularSearches, setPopularSearches] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef(null);

  // Load search history and popular searches on mount
  useEffect(() => {
    setSearchHistory(getSearchHistory());
    setPopularSearches(getPopularSearches());
  }, []);

  // Close search on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get suggestions as user types
  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      const fetchSuggestions = async () => {
        setIsLoading(true);
        try {
          const results = await getSearchSuggestions(searchQuery, 5);
          setSuggestions(results);
          setShowSuggestions(true);
        } catch (error) {
          console.error('Error fetching suggestions:', error);
          setSuggestions([]);
        } finally {
          setIsLoading(false);
        }
      };
      
      // Debounce search
      const timer = setTimeout(fetchSuggestions, 300);
      return () => clearTimeout(timer);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoading(false);
    }
  }, [searchQuery]);

  // Toggle search
  const toggleSearch = () => {
    setSearchOpen(prev => !prev);
    if (!searchOpen) {
      setShowSuggestions(false);
    }
  };

  // Handle search submission
  const handleSearch = (query = searchQuery) => {
    if (!query || query.trim().length === 0) return;

    const searchTerm = query.trim();
    
    // Save to history
    saveSearchHistory(searchTerm);
    
    // Navigate to search results page
    router.push(`/search?q=${encodeURIComponent(searchTerm)}`);
    
    // Close search
    setSearchOpen(false);
    setSearchQuery('');
    setShowSuggestions(false);
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion);
    handleSearch(suggestion);
  };

  // Remove individual history item
  const removeHistoryItem = (e, itemToRemove) => {
    e.stopPropagation();
    const updatedHistory = searchHistory.filter(item => item !== itemToRemove);
    localStorage.setItem("search_history", JSON.stringify(updatedHistory));
    setSearchHistory(updatedHistory);
  };

  // Clear all search history
  const handleClearHistory = () => {
    clearSearchHistory();
    setSearchHistory([]);
  };

  return (
    <>
      {/* Search icon (always visible) */}
      <button
        type="button"
        className={`search-icon-button nav-action${searchOpen ? ' is-active' : ''}`}
        onClick={toggleSearch}
        aria-expanded={searchOpen}
        aria-label={searchOpen ? 'Close search' : 'Search'}
      >
        <div className="icon-wrapper">
          {searchOpen ? (
            <X size={20} strokeWidth={1.4} />
          ) : (
            <Search size={20} strokeWidth={1.4} aria-hidden="true" />
          )}
        </div>
        <span className="search-text nav-action-label">Search</span>
      </button>

      {/* Expanded search bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div 
            ref={searchRef} 
            className="expanded-search-bar"
            initial={{ opacity: 0, scale: 0.9, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9, x: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <div className="search-input-wrapper">
              <div className="search-icon">
                {isLoading ? (
                  <div className="search-spinner" />
                ) : (
                  <Search size={18} strokeWidth={1.4} aria-hidden="true" />
                )}
              </div>
              <input 
                type="text" 
                autoFocus
                aria-label="Search the shop"
                placeholder="Try “pet friendly” or “balcony”" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                  }
                }}
                onFocus={() => setShowSuggestions(true)}
              />
            </div>

            {/* Search Suggestions Dropdown */}
            {showSuggestions && (
              <motion.div 
                className="search-suggestions"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {/* Loading state */}
                {isLoading && (
                  <div className="suggestions-loading">
                    <div className="search-spinner-large" />
                    <span>Searching...</span>
                  </div>
                )}

                {/* Show suggestions when typing */}
                {!isLoading && suggestions.length > 0 && (
                  <div className="suggestions-section">
                    <div className="section-title">Suggestions</div>
                    {suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        className="suggestion-item"
                        onClick={() => handleSuggestionClick(suggestion)}
                      >
                        <Search size={14} aria-hidden="true" />
                        <span>{suggestion}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* No results message */}
                {!isLoading && searchQuery.length >= 2 && suggestions.length === 0 && (
                  <div className="no-results">
                    <p>Press enter to search for &quot;{searchQuery}&quot;</p>
                    <button 
                      className="search-anyway"
                      onClick={() => handleSearch()}
                    >
                      Search
                    </button>
                  </div>
                )}

                {/* Show history when not typing */}
                {!isLoading && searchQuery.length === 0 && searchHistory.length > 0 && (
                  <div className="suggestions-section">
                    <div className="section-title">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Clock size={14} />
                        Recent Searches
                      </div>
                      <button 
                        className="clear-history-btn"
                        onClick={handleClearHistory}
                        title="Clear all recent searches"
                      >
                        Clear All
                      </button>
                    </div>
                    {searchHistory.slice(0, 5).map((query, index) => (
                      <div
                        key={index}
                        className="suggestion-item-wrapper"
                      >
                        <button
                          className="suggestion-item"
                          onClick={() => handleSuggestionClick(query)}
                        >
                          <Clock size={14} />
                          <span>{query}</span>
                        </button>
                        <button
                          className="remove-history-item"
                          onClick={(e) => removeHistoryItem(e, query)}
                          title="Remove from history"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Shopping by need */}
                {!isLoading && searchQuery.length === 0 && (
                  <div className="suggestions-section">
                    <div className="section-title">What do you need?</div>
                    <div className="need-chips">
                      {NEEDS.map((n) => (
                        <button key={n.id} type="button" className="need-chip" onClick={() => handleSuggestionClick(n.query)}>{n.label}</button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Popular searches */}
                {!isLoading && searchQuery.length === 0 && (
                  <div className="suggestions-section">
                    <div className="section-title">
                      <TrendingUp size={14} />
                      Popular Searches
                    </div>
                    {popularSearches.slice(0, 5).map((search, index) => (
                      <button
                        key={index}
                        className="suggestion-item popular"
                        onClick={() => handleSuggestionClick(search)}
                      >
                        <TrendingUp size={14} />
                        <span>{search}</span>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
