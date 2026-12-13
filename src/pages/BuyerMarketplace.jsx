import React, { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useMarketplace, FALLBACK_IMAGE } from '../context/MarketplaceContext';

function formatPrice(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

function BuyerMarketplace() {
  const { products, stats, getSellerRating, addReview } = useMarketplace();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [sortBy, setSortBy] = useState('Default');

  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const searchRef = useRef(null);

  // Filter by search & category, then sort by price or rating (cities shown on cards, not sorted)
  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim();

    const filtered = products.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const category = (item.category || '').toLowerCase();
      const description = (item.description || '').toLowerCase();
      const city = (item.city || '').toLowerCase();
      const seller = (item.sellerName || '').toLowerCase();

      const matchSearch =
        query === '' ||
        name.includes(query) ||
        category.includes(query) ||
        description.includes(query) ||
        city.includes(query) ||
        seller.includes(query);

      const matchCategory =
        selectedCategory === 'All Categories' || item.category === selectedCategory;

      return matchSearch && matchCategory;
    });

    const sorted = [...filtered];
    if (sortBy === 'Price: Low to High') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'Price: High to Low') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'Highest Rated') {
      sorted.sort((a, b) => {
        const rateA = Number(getSellerRating(a.sellerId).average) || 0;
        const rateB = Number(getSellerRating(b.sellerId).average) || 0;
        return rateB - rateA;
      });
    }

    return sorted;
  }, [products, search, selectedCategory, sortBy, getSellerRating]);

  function handleClearAll() {
    setSearch('');
    setSelectedCategory('All Categories');
    setSortBy('Default');
    if (searchRef.current) {
      searchRef.current.focus();
    }
  }

  function handleRatingSubmit(e) {
    e.preventDefault();
    if (!ratingTarget) return;
    addReview({
      sellerId: ratingTarget.sellerId,
      sellerName: ratingTarget.sellerName,
      rating: ratingStars,
      comment: ratingComment
    });
    setRatingTarget(null);
    setRatingComment('');
  }

  return (
    <div className="buyer-page">
      {/* Intro Banner + Dynamic Stats */}
      <section className="hero-strip">
        <div className="hero-copy">
          <h1>Fresh from the Farm, Direct to You</h1>
          <p>
            Browse verified produce directly from local farmers. Open any seller profile to view all their listings and contact details.
          </p>
        </div>

        <div className="stats-strip">
          <div className="stat-item">
            <strong>{stats.totalProducts}</strong>
            <span>Products</span>
          </div>
          <div className="stat-item">
            <strong>{stats.totalSellers}</strong>
            <span>Sellers</span>
          </div>
          <div className="stat-item">
            <strong>★ {stats.avgRating}</strong>
            <span>Avg Rating</span>
          </div>
        </div>
      </section>

      {/* Search, Category & Sort Bar */}
      <section className="box-panel filter-bar">
        <div className="filter-field search-grow">
          <label htmlFor="crop-search">Search Produce or Seller</label>
          <input
            ref={searchRef}
            id="crop-search"
            type="text"
            placeholder="Search tomatoes, onions, wheat, vegetables..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="crop-category">Category</label>
          <select
            id="crop-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All Categories">All Categories</option>
            <option value="Vegetables">Vegetables</option>
            <option value="Fruits">Fruits</option>
            <option value="Grains">Grains</option>
            <option value="Pulses">Pulses</option>
            <option value="Dairy">Dairy</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="crop-sort">Sort By</label>
          <select
            id="crop-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="Default">Default</option>
            <option value="Price: Low to High">Price: Low to High</option>
            <option value="Price: High to Low">Price: High to Low</option>
            <option value="Highest Rated">Highest Rated</option>
          </select>
        </div>

        <div className="filter-field btn-align">
          <button type="button" className="btn-secondary" onClick={handleClearAll}>
            Clear
          </button>
        </div>
      </section>

      {/* Crops Grid */}
      <section>
        <div className="section-head">
          <h2>Available Produce</h2>
          <span className="muted-text">
            Showing {filteredProducts.length} of {products.length} items
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="box-panel empty-state">
            <p className="muted-text">No produce matched your search or category.</p>
            <button type="button" className="btn-primary" onClick={handleClearAll}>
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="crops-grid">
            {filteredProducts.map((product) => {
              const rating = getSellerRating(product.sellerId);

              return (
                <article key={product.id} className="crop-card">
                  <div className="crop-img-wrap">
                    <img
                      src={product.image || FALLBACK_IMAGE}
                      alt={product.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = FALLBACK_IMAGE;
                      }}
                    />
                    <span className="img-category-tag">{product.category}</span>
                  </div>

                  <div className="crop-card-body">
                    <div className="crop-title-row">
                      <h3>{product.name}</h3>
                      <span className="city-pill">{product.city}</span>
                    </div>

                    <div className="crop-price-line">
                      <span className="price-value">{formatPrice(product.price)}</span>
                      <span className="muted-text"> / {product.unit}</span>
                      <span className="stock-label">
                        {product.quantity} {product.unit} available
                      </span>
                    </div>

                    <p className="crop-desc">{product.description}</p>

                    <div className="crop-seller-line">
                      <span className="seller-tag">{product.sellerName}</span>
                      <span className="rating-tag">
                        {rating.average
                          ? `★ ${rating.average} (${rating.count})`
                          : 'New Seller'}
                      </span>
                    </div>

                    <div className="crop-actions">
                     

                      <Link
                       to={`/marketplace/seller-profile/${product.sellerId}`}
                        className="btn-primary"
                      >
                        View Seller
                      </Link>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setRatingTarget(product);
                          setRatingStars(5);
                        }}
                      >
                        Rate Seller
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Rating Modal */}
      {ratingTarget && (
        <div className="modal-backdrop">
          <div className="box-panel modal-card">
            <div className="modal-head">
              <h3>Rate {ratingTarget.sellerName}</h3>
              <button type="button" className="icon-close" onClick={() => setRatingTarget(null)}>
                ×
              </button>
            </div>

            <form onSubmit={handleRatingSubmit}>
              <div className="form-group">
                <label>Rating (1 to 5)</label>
                <select
                  value={ratingStars}
                  onChange={(e) => setRatingStars(e.target.value)}
                >
                  <option value="5">5 ★ — Excellent</option>
                  <option value="4">4 ★ — Good</option>
                  <option value="3">3 ★ — Average</option>
                  <option value="2">2 ★ — Below Average</option>
                  <option value="1">1 ★ — Poor</option>
                </select>
              </div>

              <div className="form-group">
                <label>Comment (Optional)</label>
                <textarea
                  rows="3"
                  placeholder="Share your feedback..."
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                />
              </div>

              <div className="row-actions end">
                <button type="button" className="btn-secondary" onClick={() => setRatingTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BuyerMarketplace;
