'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Topbar from '@/components/general/Topbar';
import Navbar from '@/components/general/Navbar';
import Footer from '@/components/general/Footer';
import WhatsAppButton from '@/components/general/WhatsAppButton';
import Button from '@/components/general/Button';
import { setStickyHeaderData } from '@/lib/stickyHeaderStore';
import ProductGrid, { PAGE_SIZE } from '@/components/products/ProductGrid';
import TheLoader from '@/components/general/TheLoader';
import { searchProducts } from '@/lib/searchService';
import { getCategories } from '@/lib/services/productService';
import { Search, X, Grid, List } from 'lucide-react';
import '@/styles/products.scss';
import PlateHeader from '@/components/flora/PlateHeader';
import { NEEDS, readNeed } from '@/lib/needs';
import { track } from '@/lib/track';

/** Searches by need, one tap away. */
function NeedChips({ query, className = '' }) {
  const current = readNeed(query)?.need.id;
  return (
    <nav className={`need-chips ${className}`} aria-label="Shop by need">
      {NEEDS.map((n) => (
        <Link key={n.id} prefetch={false} href={`/search?q=${encodeURIComponent(n.query)}`} className="need-chip" aria-current={current === n.id ? 'page' : undefined}>{n.label}</Link>
      ))}
    </nav>
  );
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const query = searchParams.get('q') || '';

  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  const [filters, setFilters] = useState({
    category: '',
    inStock: false,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  // the same array between renders, so the grid keeps the rows already shown
  const pageResults = useMemo(() => searchResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [searchResults, page]);

  // Fetch categories
  useEffect(() => {
    async function fetchCategories() {
      try {
        const { data: fetchedCategories } = await getCategories();
        setCategories(fetchedCategories || []);
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    }
    fetchCategories();
  }, []);

  // Fetch search results
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      setPage(1);

      try {
        const results = await searchProducts(query, filters);
        setSearchResults(results);
        track('search', { search_term: query, results: results.length });
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setLoading(false);
      }
    };

    if (query) {
      fetchResults();
    } else {
      setLoading(false);
    }
  }, [query, filters]);

  // Update sticky header based on search results
  useEffect(() => {
    const title = searchResults.length === 0 ? "No Results Found" : "Search Results";
    const subtitle = searchResults.length === 0 
      ? `for "${query}"` 
      : `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''}`;
    
    setStickyHeaderData({ title, subtitle });
    return () => setStickyHeaderData({ title: null, subtitle: null });
  }, [searchResults, query]);

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  const handleClearFilters = () => {
    setFilters({ category: '', inStock: false });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.category) count++;
    if (filters.inStock) count++;
    return count;
  };

  const totalPages = Math.ceil(searchResults.length / PAGE_SIZE) || 1;

  return (
    <>
      <Topbar />
      <Navbar />
      
      <div className="products-page">
        {/* Search Header */}
        <PlateHeader
          title={`“${query}”`}
          description={loading ? 'Searching…' : `${searchResults.length} ${searchResults.length === 1 ? 'product' : 'products'}`}
        />
        {searchResults.length > 0 && <NeedChips query={query} className="need-chips--row" />}

        <div className="main-products-container has-filters">
          {/* Backdrop Overlay */}
          {showFilters && (
            <div 
              className="filters-backdrop"
              onClick={() => setShowFilters(false)}
            />
          )}

          {/* Filters Sidebar */}
          <aside className={`filters-sidebar ${showFilters ? 'show' : 'hide'}`}>
            <div className="filters-header">
              <h3>
                <img src="/icons/hamMenu.webp" alt="Filters" width={16} height={16} />
                Filters
              </h3>
              <button 
                className="toggle-filters-mobile"
                onClick={() => setShowFilters(!showFilters)}
              >
                <X size={20} />
              </button>
            </div>

            {/* Active Filters */}
            {getActiveFiltersCount() > 0 && (
              <div className="active-filters">
                <div className="active-filters-header">
                  <span>{getActiveFiltersCount()} active filter{getActiveFiltersCount() > 1 ? 's' : ''}</span>
                  <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                    Clear all
                  </Button>
                </div>
                <div className="active-filter-tags">
                  {filters.category && (
                    <span className="filter-tag">
                      {categories.find(c => c.slug === filters.category)?.name || filters.category}
                      <X size={14} onClick={() => handleFilterChange('category', '')} />
                    </span>
                  )}
                  {filters.inStock && (
                    <span className="filter-tag">
                      In Stock Only
                      <X size={14} onClick={() => handleFilterChange('inStock', false)} />
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Category Filter */}
            <div className="filter-section">
              <h4>Categories</h4>
              <div className="category-list">
                {categories.map((cat) => (
                  <label key={cat.slug} className="category-item">
                    <input
                      type="checkbox"
                      checked={filters.category === cat.slug}
                      onChange={() => handleFilterChange('category', filters.category === cat.slug ? '' : cat.slug)}
                    />
                    <span className="category-icon">{cat.icon}</span>
                    <span className="category-name">{cat.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Availability Filter */}
            <div className="filter-section">
              <h4>Availability</h4>
              <label className="checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.inStock}
                  onChange={(e) => handleFilterChange('inStock', e.target.checked)}
                />
                <span>In Stock Only</span>
              </label>
            </div>
          </aside>

          {/* Main Content */}
          <main className="products-main">
            {/* Toolbar */}
            <div className="products-toolbar">
              <div className="toolbar-left">
                <button 
                  className="mobile-filter-toggle"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <img src="/icons/hamMenu.webp" alt="Filters" width={18} height={18} />
                  Filters {getActiveFiltersCount() > 0 && `(${getActiveFiltersCount()})`}
                </button>
                <p className="results-count">
                  Showing <strong>{searchResults.length}</strong> result{searchResults.length !== 1 ? 's' : ''} for &quot;{query}&quot;
                </p>
              </div>
              
              <div className="toolbar-right">
                {/* View Toggle */}
                <div className="view-toggle">
                  <button
                    className={viewMode === 'grid' ? 'active' : ''}
                    onClick={() => setViewMode('grid')}
                    title="Grid View"
                  >
                    <Grid size={18} />
                  </button>
                  <button
                    className={viewMode === 'list' ? 'active' : ''}
                    onClick={() => setViewMode('list')}
                    title="List View"
                  >
                    <List size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Products Grid/List */}
            {loading && searchResults.length === 0 ? (
              <div className="products-loading">
                <TheLoader />
              </div>
            ) : searchResults.length === 0 ? (
              <div className="no-results">
                <Search size={64} />
                <h2>No products found</h2>
                <p>Try another word, or start from what you need</p>
                <NeedChips query={query} />
                <Button variant="primary" size="lg" onClick={() => router.push('/products')}>
                  Browse All Products
                </Button>
                <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(0, 128, 128, 0.05)', borderRadius: '12px', border: '1px solid rgba(0, 128, 128, 0.2)' }}>
                  <p style={{ fontStyle: 'italic', marginBottom: '1rem', color: 'white' }}>
                    Can&apos;t find it in our Garden? Contact our Farmers, and they will curate the plant for you. No Extra Charges!!!
                  </p>
                  <a 
                    href="https://wa.me/919204745612?text=Hi,%20I%20can't%20find%20a%20specific%20plant.%20Can%20you%20help%20me%20find%20it?" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ display: 'inline-block', padding: '0.75rem 1.5rem', background: '#25D366', color: 'white', borderRadius: '8px', textDecoration: 'none', fontWeight: '600' }}
                  >
                    Contact on WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <ProductGrid
                products={pageResults}
                viewMode={viewMode}
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            )}
          </main>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<TheLoader />}>
      <SearchContent />
    </Suspense>
  );
}
