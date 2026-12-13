'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Breadcrumbs from '@/components/general/Breadcrumbs';
import { getProducts, getPriceRange } from '@/lib/productHelpers';
import { ChevronDown, X, Grid, List, Search } from 'lucide-react';
import TheLoader from '@/components/general/TheLoader';
import ProductGrid, { PAGE_SIZE } from '@/components/products/ProductGrid';
import WhyChooseUs from "@/components/products/WhyChooseUs";
import '@/styles/products.scss';

export default function SubcategoryPage() {
  const params = useParams();
  const slug = params.subcategory || '';
  const subcategory = slug.replace(/-/g, ' '); // for display; queries match on the slug
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPossiblePrice, setMaxPossiblePrice] = useState(10000);
  const [maxPrice, setMaxPrice] = useState(null); // null: no price limit chosen

  useEffect(() => {
    getPriceRange(null, slug).then((range) => setMaxPossiblePrice(range.max));
  }, [slug]);

  useEffect(() => {
    fetchProducts();
  }, [slug, sortBy, sortOrder, currentPage, searchQuery, inStockOnly, maxPrice]);

  const fetchProducts = async () => {
    setLoading(true);
    const result = await getProducts({
      subcategory: slug,
      sortBy,
      sortOrder,
      page: currentPage,
      limit: PAGE_SIZE,
      maxPrice,
      inStock: inStockOnly ? true : null,
      searchQuery: searchQuery.trim() || null,
    });

    setProducts(result.products);
    setTotalPages(result.totalPages);
    setTotalProducts(result.total);
    setLoading(false);
  };

  const handleSortChange = (newSortBy, order = null) => {
    if (sortBy === newSortBy) {
      if (order) {
        setSortOrder(order);
      } else {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      }
    } else {
      setSortBy(newSortBy);
      if (order) {
        setSortOrder(order);
      } else {
        setSortOrder(newSortBy === 'price' ? 'asc' : 'desc');
      }
    }
    setShowSortDropdown(false);
    setCurrentPage(1);
  };

  const getSortLabel = () => {
    const labels = {
      'created_at': 'Newest First',
      'name': 'Name',
      'price': sortOrder === 'asc' ? 'Price: Low to High' : 'Price: High to Low',
      'rating': 'Highest Rated',
    };
    return labels[sortBy] || 'Sort By';
  };

  const activeFilters = (maxPrice !== null) + inStockOnly;
  const clearFilters = () => {
    setMaxPrice(null);
    setInStockOnly(false);
    setCurrentPage(1);
  };

  return (
    <>
      <div className="products-page">
        <Breadcrumbs items={[
          { label: 'Products', href: '/products' },
          { label: subcategory.charAt(0).toUpperCase() + subcategory.slice(1) }
        ]} />

        {/* Page Header */}
        <div className="products-header">
          <picture>
            <source media="(max-width: 768px)" srcSet="/pages/ProductsMobile.webp" />
            <img
              src="/pages/ProductsDesktop.webp"
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <div className="header-content">
            <h1>{subcategory.charAt(0).toUpperCase() + subcategory.slice(1)}</h1>
            <p>Explore our collection of {subcategory} plants and products</p>
          </div>
        </div>

        <div className="main-products-container has-filters">
          {showFilters && <div className="filters-backdrop" onClick={() => setShowFilters(false)} />}

          <aside className={`filters-sidebar ${showFilters ? 'show' : 'hide'}`}>
            <div className="filters-header">
              <h3>
                <img src="/icons/hamMenu.webp" alt="" width={16} height={16} />
                Filters
              </h3>
              <button type="button" className="toggle-filters-mobile" onClick={() => setShowFilters(false)} aria-label="Close filters">
                <X size={20} />
              </button>
            </div>

            {activeFilters > 0 && (
              <div className="active-filters">
                <div className="active-filters-header">
                  <span>{activeFilters} active filter{activeFilters > 1 ? 's' : ''}</span>
                  <button type="button" onClick={clearFilters} className="clear-all">
                    Clear all
                  </button>
                </div>
              </div>
            )}

            <div className="filter-section">
              <h4>Price</h4>
              <input
                type="range"
                min="0"
                max={maxPossiblePrice}
                value={maxPrice ?? maxPossiblePrice}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setMaxPrice(value >= maxPossiblePrice ? null : value);
                  setCurrentPage(1);
                }}
                className="price-slider"
                aria-label="Highest price"
              />
              <div className="price-range-display">Up to ₹{maxPrice ?? maxPossiblePrice}</div>
            </div>

            <div className="filter-section">
              <h4>Availability</h4>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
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
                <button type="button" className="mobile-filter-toggle" onClick={() => setShowFilters(true)}>
                  <img src="/icons/hamMenu.webp" alt="" width={18} height={18} />
                  Filters {activeFilters > 0 && `(${activeFilters})`}
                </button>
                <p className="results-count">
                  {totalProducts > 0 && (
                    <>
                      Showing <strong>{(currentPage - 1) * PAGE_SIZE + 1}–{(currentPage - 1) * PAGE_SIZE + products.length}</strong> of{' '}
                      <strong>{totalProducts}</strong> products
                    </>
                  )}
                </p>
              </div>
              
              <div className="toolbar-center">
                <div className="toolbar-search">
                  <Search size={18} />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Search products"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="clear-search"
                      onClick={() => {
                        setSearchQuery('');
                        setCurrentPage(1);
                      }}
                      aria-label="Clear search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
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

                {/* Sort Dropdown */}
                <div className="sort-dropdown">
                  <button
                    className="sort-button"
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                  >
                    {getSortLabel()}
                    <ChevronDown size={16} />
                  </button>
                  {showSortDropdown && (
                    <div className="sort-options">
                      <button onClick={() => handleSortChange('created_at')}>
                        Newest First
                      </button>
                      <button onClick={() => handleSortChange('name')}>
                        Name (A-Z)
                      </button>
                      <button onClick={() => handleSortChange('price', 'asc')}>
                        Price: Low to High
                      </button>
                      <button onClick={() => handleSortChange('price', 'desc')}>
                        Price: High to Low
                      </button>
                      <button onClick={() => handleSortChange('rating')}>
                        Highest Rated
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Products Grid/List */}
            {products.length > 0 ? (
              <div className={loading ? 'grid-busy' : undefined}>
                <ProductGrid
                  products={products}
                  viewMode={viewMode}
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            ) : loading ? (
              <div className="products-loading">
                <TheLoader />
              </div>
            ) : (
              <div className="no-products">
                <p>No products found in this category.</p>
                <a href="/products" className="clear-filters-button">
                  Browse All Products
                </a>
              </div>
            )}
          </main>
        </div>
        <WhyChooseUs />
      </div>
    </>
  );
}
