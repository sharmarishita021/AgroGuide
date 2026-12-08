import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './Marketplace.css';
import { useMarketplace } from '../context/MarketplaceContext';
import { useDebounce } from '../hooks/useDebounce';
import { calculateDistanceKm } from '../utils/distance';
import { getProductImage } from '../data/imagesData';
import { DISTRICTS_DATA } from '../data/localitiesData';
import { fetchMandiPrices, getMandiBenchmark } from '../services/mandiService';
import BuyerLocationPicker from '../components/marketplace/BuyerLocationPicker';
import MandiBoard from '../components/marketplace/MandiBoard';
import BusinessHub from '../components/marketplace/BusinessHub';
import MarginCalculatorModal from '../components/marketplace/MarginCalculatorModal';
import OrderModal from '../components/marketplace/OrderModal';
import RateProductModal from '../components/marketplace/RateProductModal';
import WeatherSellAdvisory from '../components/marketplace/WeatherSellAdvisory';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=600&q=80';

function Marketplace() {
  const { products, buyerLocation, addProduct } = useMarketplace();

  const DEMO_SELLER_EMAIL = 'demo.seller@agroguide.com';
  const DEMO_SELLER_PASSWORD = 'AgroGuide@123';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  // Navigation & Filtering
  const [page, setPage] = useState('buyer'); // 'buyer' | 'seller'
  const [marketTab, setMarketTab] = useState('browse'); // 'browse' | 'mandi' | 'b2b'
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [category, setCategory] = useState('All');
  const [radiusKm, setRadiusKm] = useState(0); // 0 = All India, or 15 / 30 / 50 / 250 km

  // APMC Mandi Feed state
  const [mandis, setMandis] = useState([]);
  const [mandiSource, setMandiSource] = useState('');
  const [mandiLoading, setMandiLoading] = useState(false);

  // Modals for Direct Order, Rating, and Landed Cost / Margin Calculator
  const [orderProduct, setOrderProduct] = useState(null);
  const [rateProductTarget, setRateProductTarget] = useState(null);
  const [calcTarget, setCalcTarget] = useState(null);

  // Seller auth states (preserved from existing project)
  const [showLogin, setShowLogin] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [sellerFullName, setSellerFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sellerName, setSellerName] = useState('');

  // Seller Product form states
  const [name, setName] = useState('');
  const [newCategory, setNewCategory] = useState('Grains & Cereals');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('Quintal');
  const [description, setDescription] = useState('');
  const [stock, setStock] = useState('');
  const [districtId, setDistrictId] = useState(buyerLocation?.districtId || 'ka-bengaluru');
  const [organicCertified, setOrganicCertified] = useState(true);

  // Popup & Cart
  const [showMessage, setShowMessage] = useState(false);
  const [messageTitle, setMessageTitle] = useState('');
  const [messageText, setMessageText] = useState('');
  const [cartCount, setCartCount] = useState(0);

  const categories = [
    'All',
    'Grains & Cereals',
    'Fruits & Vegetables',
    'Oils & Seeds',
    'Seeds & Saplings',
    'Bio-Fertilizers & Soil',
    'Machinery & Tools'
  ];

  const loadMandiFeed = useCallback(async () => {
    setMandiLoading(true);
    try {
      const res = await fetchMandiPrices({});
      setMandis(res.records);
      setMandiSource(res.source);
    } finally {
      setMandiLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMandiPrices({}).then((res) => {
      if (!active) return;
      setMandis(res.records);
      setMandiSource(res.source);
    });
    return () => {
      active = false;
    };
  }, []);

  const showPopup = (title, text) => {
    setMessageTitle(title);
    setMessageText(text);
    setShowMessage(true);
  };

  const getSavedSellers = () => {
    try {
      return JSON.parse(localStorage.getItem('agroguideSellers') || '[]');
    } catch {
      return [];
    }
  };

  const openSellerPage = () => {
    if (sellerName) {
      setPage('seller');
    } else {
      setAuthMode('login');
      setShowLogin(true);
    }
  };

  const handleSignup = (e) => {
    e.preventDefault();
    if (!sellerFullName.trim() || !email.trim() || !password) {
      showPopup('Missing details', 'Please fill in your name, email and password.');
      return;
    }
    if (!emailRegex.test(email.trim())) {
      showPopup('Invalid email', 'Enter a valid email address.');
      return;
    }
    if (!passwordRegex.test(password)) {
      showPopup('Weak password', 'Password must have 8+ chars with uppercase, lowercase, number and symbol.');
      return;
    }
    const savedSellers = getSavedSellers();
    if (savedSellers.some((s) => s.email.toLowerCase() === email.trim().toLowerCase())) {
      showPopup('Account already exists', 'This email is already registered. Please sign in.');
      setAuthMode('login');
      return;
    }
    savedSellers.push({
      id: Date.now(),
      name: sellerFullName.trim(),
      email: email.trim().toLowerCase(),
      password
    });
    localStorage.setItem('agroguideSellers', JSON.stringify(savedSellers));
    setSellerFullName('');
    setPassword('');
    setAuthMode('login');
    showPopup('Account created!', 'Your account has been created. Please sign in.');
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (email.trim().toLowerCase() === DEMO_SELLER_EMAIL && password === DEMO_SELLER_PASSWORD) {
      setSellerName('Demo Seller');
      setShowLogin(false);
      setPage('seller');
      setEmail('');
      setPassword('');
      showPopup('Login successful!', 'Welcome to your Demo Seller dashboard.');
      return;
    }
    const found = getSavedSellers().find(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase() && s.password === password
    );
    if (!found) {
      showPopup('Login failed', 'Incorrect email or password. Please try again.');
      return;
    }
    setSellerName(found.name);
    setShowLogin(false);
    setPage('seller');
    setEmail('');
    setPassword('');
    showPopup('Login successful!', `Welcome back, ${found.name}!`);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showPopup('Missing name', 'Please enter a product name.');
      return;
    }
    if (!price || Number(price) <= 0) {
      showPopup('Invalid price', 'Please enter a valid price.');
      return;
    }

    const dist = DISTRICTS_DATA.find((d) => d.id === districtId) || DISTRICTS_DATA[0];
    addProduct({
      title: name.trim(),
      category: newCategory,
      price: Number(price),
      unit,
      quantityAvailable: Number(stock) || 20,
      farmerName: sellerName || 'Demo Seller',
      farmName: `${sellerName || 'AgroGuide'} Direct Farm`,
      districtId: dist.id,
      district: dist.name,
      state: dist.stateName,
      stateId: dist.stateId,
      lat: dist.lat,
      lon: dist.lon,
      organicCertified,
      verifiedSeller: true,
      listingStatus: 'Available',
      description: description.trim() || 'Direct farm harvest listed on AgroGuide.'
    });

    setName('');
    setPrice('');
    setDescription('');
    setStock('');
    showPopup('Product published!', 'Your harvest is live on the closest-to-farthest marketplace.');
  };

  // Compute distance from buyerLocation, filter by category/search/radius, and sort Closest -> Farthest
  const sortedProducts = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const bLat = buyerLocation?.lat || 13.2248;
    const bLon = buyerLocation?.lon || 77.5756;

    return products
      .map((p) => {
        const title = p.title || p.name || 'Farm Produce';
        const dist = calculateDistanceKm(bLat, bLon, p.lat, p.lon);
        return { ...p, title, distanceKm: dist };
      })
      .filter((p) => {
        const matchesCategory = category === 'All' || p.category === category;
        const matchesSearch =
          !query ||
          p.title.toLowerCase().includes(query) ||
          (p.description || '').toLowerCase().includes(query) ||
          (p.district || '').toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query);
        const matchesRadius = radiusKm === 0 || p.distanceKm <= radiusKm;
        return matchesCategory && matchesSearch && matchesRadius;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [products, buyerLocation, category, debouncedSearch, radiusKm]);

  const viewProduct = (p) => {
    const bench = getMandiBenchmark(p);
    showPopup(
      p.title,
      `${p.description || 'No description available.'} Price: ₹${p.price}/${p.unit} (${p.distanceKm} km away). Local APMC Modal: ₹${bench?.modalPrice}/Qtl at ${bench?.mandiName}.`
    );
  };

  const addToCart = (p) => {
    setCartCount((prev) => prev + 1);
    showPopup('Added to basket', `${p.title} was added to your basket.`);
  };

  return (
    <main className="ag-marketplace">
      {/* Top Navbar */}
      <header className="ag-topbar">
        <a className="ag-brand" href="#marketplace" onClick={() => setPage('buyer')}>
          <span className="ag-brand-icon">✳</span>
          <span>Agro<span>Guide</span></span>
        </a>

        <nav className="ag-main-nav">
          <a
            className={page === 'buyer' && marketTab === 'browse' ? 'active' : ''}
            href="#marketplace"
            onClick={(e) => {
              e.preventDefault();
              setPage('buyer');
              setMarketTab('browse');
            }}
          >
            Direct Listings
          </a>
          <a
            className={page === 'buyer' && marketTab === 'mandi' ? 'active' : ''}
            href="#mandi-prices"
            onClick={(e) => {
              e.preventDefault();
              setPage('buyer');
              setMarketTab('mandi');
            }}
          >
            APMC Mandi &amp; Trends
          </a>
          <a
            className={page === 'buyer' && marketTab === 'b2b' ? 'active' : ''}
            href="#b2b-fpo"
            onClick={(e) => {
              e.preventDefault();
              setPage('buyer');
              setMarketTab('b2b');
            }}
          >
            B2B RFQ &amp; FPO Pool
          </a>
        </nav>

        <div className="ag-header-actions">
          <button
            className="ag-cart-button"
            onClick={() => showPopup('Your basket', `You have ${cartCount} item(s) in your basket.`)}
          >
            ♧ Basket <b>{cartCount}</b>
          </button>

          <button className="ag-seller-button" onClick={openSellerPage}>
            {!sellerName ? 'Become a seller ↗' : 'Seller dashboard ↗'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="ag-hero" id="marketplace">
        <div className="ag-hero-copy">
          <div className="ag-eyebrow">
            <span /> DIRECT FARMER-TO-BUYER EXCHANGE
          </div>
          <h1>
            Good things grow<br />when we <em>trade directly.</em>
          </h1>
          <p>
            Compare real-time APMC mandi benchmarks, check weather-triggered Hold or Sell signals, and sort produce closest to farthest.
          </p>

          <button
            className="ag-hero-cta"
            onClick={() => document.getElementById('ag-products')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Explore marketplace <span>↘</span>
          </button>

          <div className="ag-hero-stats">
            <div>
              <strong>{products.length}+</strong>
              <span>Verified listings</span>
            </div>
            <i />
            <div>
              <strong>{buyerLocation?.districtName || 'Bengaluru Rural'}</strong>
              <span>Active proximity hub</span>
            </div>
          </div>
        </div>

        <div className="ag-hero-art">
          <div className="ag-art-circle ag-art-circle-one" />
          <div className="ag-art-circle ag-art-circle-two" />
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85"
            alt="Green agricultural fields"
          />
          <div className="ag-floating-note">
            <span>✦</span>
            <div>
              <strong>0% Middleman Fee</strong>
              <small>Live Mandi Spread &amp; Net Margin Tools</small>
            </div>
          </div>
          <div className="ag-art-label">
            FROM OUR FIELDS<br />TO YOUR DOOR.
          </div>
        </div>
      </section>

      {/* View Switcher Header */}
      <section className="ag-market-tools" id="ag-products">
        <div>
          <p className="ag-section-kicker">THE MARKETPLACE</p>
          <h2>Find harvests <em>closest to you.</em></h2>
          <p className="ag-section-subtitle">
            Pin-code geocoding, proximity filtering, live APMC benchmarks &amp; FPO bulk pooling.
          </p>
        </div>

        <div className="ag-interface-switch">
          <button
            className={page === 'buyer' && marketTab === 'browse' ? 'selected' : ''}
            onClick={() => {
              setPage('buyer');
              setMarketTab('browse');
            }}
          >
            Listings
          </button>
          <button
            className={page === 'buyer' && marketTab === 'mandi' ? 'selected' : ''}
            onClick={() => {
              setPage('buyer');
              setMarketTab('mandi');
            }}
          >
            Mandi Trends
          </button>
          <button
            className={page === 'buyer' && marketTab === 'b2b' ? 'selected' : ''}
            onClick={() => {
              setPage('buyer');
              setMarketTab('b2b');
            }}
          >
            B2B / FPO Pool
          </button>
          <button
            className={page === 'seller' ? 'selected' : ''}
            onClick={openSellerPage}
          >
            Seller view
          </button>
        </div>
      </section>

      {/* BUYER VIEW */}
      {page === 'buyer' && (
        <div className="ag-buyer-shell">
          <BuyerLocationPicker />

          {marketTab === 'mandi' && (
            <MandiBoard
              mandis={mandis}
              source={mandiSource}
              loading={mandiLoading}
              onRefresh={loadMandiFeed}
            />
          )}

          {marketTab === 'b2b' && <BusinessHub />}

          {marketTab === 'browse' && (
            <div>
              {/* Weather-Triggered Hold or Sell Decision Prompt */}
              <WeatherSellAdvisory
                buyerLocation={buyerLocation}
                mandis={mandis}
                onOpenMandiTab={() => setMarketTab('mandi')}
              />

              {/* Radius Filter Bar (Closest to Farthest Synced) */}
              <div className="ag-radius-bar">
                <span className="ag-radius-label">Distance Filter from {buyerLocation?.districtName}:</span>
                <div className="ag-radius-pills" role="group" aria-label="Distance radius filter">
                  {[
                    { value: 0, label: 'All India' },
                    { value: 15, label: 'Within 15 km' },
                    { value: 30, label: 'Within 30 km' },
                    { value: 50, label: 'Within 50 km' },
                    { value: 250, label: 'Within 250 km' }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`ag-radius-btn ${radiusKm === opt.value ? 'active' : ''}`}
                      onClick={() => setRadiusKm(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <section className="ag-categories">
                <div className="ag-category-heading">
                  <h3>Shop by category</h3>
                  <span>Sorted closest to farthest from {buyerLocation?.districtName}</span>
                </div>

                <div className="ag-category-list">
                  {categories.map((item) => (
                    <button
                      key={item}
                      className={`ag-category-chip ${category === item ? 'selected' : ''}`}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                      {category === item && <b>✓</b>}
                    </button>
                  ))}
                </div>
              </section>

              {/* Products Grid Section */}
              <section className="ag-product-section">
                <div className="ag-products-heading">
                  <div>
                    <h2>{category === 'All' ? 'Direct Farm Harvests' : category}</h2>
                    <p>
                      {sortedProducts.length} listing(s)
                      {radiusKm > 0 ? ` within ${radiusKm} km` : ' across India'} (Closest first)
                    </p>
                  </div>

                  <label className="ag-search-box">
                    <span>⌕</span>
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search crop, district, farmer..."
                    />
                    {search && (
                      <button type="button" onClick={() => setSearch('')}>
                        ×
                      </button>
                    )}
                  </label>
                </div>

                {sortedProducts.length > 0 ? (
                  <div className="ag-product-grid">
                    {sortedProducts.map((product) => {
                      const bench = getMandiBenchmark(product);
                      const status = product.listingStatus || 'Available';
                      const imgSrc = getProductImage(product) || product.image || FALLBACK_IMAGE;

                      return (
                        <div className="ag-product-card" key={product.id}>
                          <div className="ag-product-image-wrap">
                            <img
                              className="ag-product-image"
                              src={imgSrc}
                              alt={product.title}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = FALLBACK_IMAGE;
                              }}
                            />
                            <span className="ag-product-badge">
                              {product.distanceKm} km away
                            </span>
                            <button
                              className="ag-quick-view"
                              onClick={() => viewProduct(product)}
                            >
                              Quick view ↗
                            </button>
                          </div>

                          <div className="ag-product-content">
                            <div className="ag-product-meta">
                              <span>{product.category}</span>
                              <span className={`ag-status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`}>
                                {status}
                              </span>
                            </div>

                            <h3>{product.title}</h3>

                            <div className="ag-badge-strip">
                              {product.verifiedSeller !== false && (
                                <span className="ag-mini-badge verified">Verified Farm</span>
                              )}
                              {product.organicCertified && (
                                <span className="ag-mini-badge organic">Organic</span>
                              )}
                            </div>

                            <p className="ag-product-description">
                              {product.description || 'Quality farming product.'}
                            </p>

                            {bench && (
                              <div className="ag-mandi-compare-pill">
                                Mandi Modal: ₹{bench.modalPrice.toLocaleString('en-IN')}/qtl
                                {' · '}
                                <strong>
                                  {bench.diffPercent <= 0
                                    ? `${Math.abs(bench.diffPercent)}% below mandi`
                                    : `+${bench.diffPercent}% vs mandi`}
                                </strong>
                              </div>
                            )}

                            <div className="ag-product-bottom">
                              <div>
                                <strong>₹{product.price.toLocaleString('en-IN')}</strong>
                                <small> / {product.unit}</small>
                              </div>
                              <div className="ag-card-btn-group">
                                <button
                                  type="button"
                                  className="ag-sub-btn"
                                  onClick={() => setCalcTarget(product)}
                                  title="Net Margin vs APMC Calculator"
                                >
                                  Margin
                                </button>
                                <button
                                  type="button"
                                  className="ag-sub-btn"
                                  onClick={() => setRateProductTarget(product)}
                                >
                                  ★ {Number(product.rating || 5).toFixed(1)}
                                </button>
                                <button
                                  type="button"
                                  className="ag-add-button"
                                  onClick={() => addToCart(product)}
                                  title="Add to basket"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <p className="ag-seller-name">
                              {product.farmerName} • {product.district}, {product.state}
                            </p>

                            <button
                              type="button"
                              className="ag-order-direct-btn"
                              disabled={status === 'Sold Out'}
                              onClick={() => setOrderProduct(product)}
                            >
                              {status === 'Sold Out' ? 'Sold Out' : 'Order Direct from Farmer →'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="ag-empty-state">
                    <span>⌕</span>
                    <h3>No listings within {radiusKm || 'selected'} filter</h3>
                    <p>Try expanding the distance radius or resetting search/category filters.</p>
                    <button
                      onClick={() => {
                        setSearch('');
                        setCategory('All');
                        setRadiusKm(0);
                      }}
                    >
                      Show all listings
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* SELLER DASHBOARD VIEW */}
      {page === 'seller' && sellerName && (
        <section className="ag-seller-dashboard">
          <div className="ag-seller-welcome">
            <div>
              <p className="ag-section-kicker">SELLER STUDIO</p>
              <h2>Bring your harvest <em>to market.</em></h2>
              <p>Published items sync automatically to the map, proximity list, and Mandi comparator.</p>
            </div>
            <div className="ag-seller-avatar">
              {sellerName.charAt(0).toUpperCase()}
            </div>
          </div>

          <div className="ag-seller-layout">
            <form className="ag-listing-form" onSubmit={handleAddProduct}>
              <div className="ag-form-heading">
                <span>01</span>
                <div>
                  <h3>List a new product</h3>
                  <p>Fields marked * are required.</p>
                </div>
              </div>

              <label>
                Product name *
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Doddaballapura Red Ragi"
                  required
                />
              </label>

              <div className="ag-form-row">
                <label>
                  Category *
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                    {categories.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Price (₹) *
                  <input
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 4200"
                    required
                  />
                </label>
              </div>

              <div className="ag-form-row">
                <label>
                  Price unit
                  <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                    <option value="Quintal">Quintal</option>
                    <option value="Kg">Kg</option>
                    <option value="50kg Bag">50kg Bag</option>
                    <option value="Liter">Liter</option>
                  </select>
                </label>

                <label>
                  Stock quantity
                  <input
                    type="number"
                    min="1"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="e.g. 25"
                  />
                </label>
              </div>

              <div className="ag-form-row">
                <label>
                  Farm District *
                  <select value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
                    {DISTRICTS_DATA.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}, {d.stateName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ag-checkbox-inline">
                  <input
                    type="checkbox"
                    checked={organicCertified}
                    onChange={(e) => setOrganicCertified(e.target.checked)}
                  />
                  Certified Organic Harvest
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows="3"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe variety, moisture, or FPO batch..."
                />
              </label>

              <button className="ag-publish-button" type="submit">
                Publish product <span>↗</span>
              </button>
            </form>

            <aside className="ag-seller-side">
              <div className="ag-side-card ag-side-green">
                <span className="ag-side-icon">✳</span>
                <h3>Your farm, your business.</h3>
                <p>Listings include automatic APMC mandi comparison and net margin calculation.</p>
                <div className="ag-side-stat">
                  <strong>{products.length}</strong>
                  <span>Total products in marketplace</span>
                </div>
              </div>

              <button className="ag-back-to-buyer" onClick={() => setPage('buyer')}>
                ← Back to buyer marketplace
              </button>

              <button
                className="ag-back-to-buyer"
                onClick={() => {
                  setSellerName('');
                  setPage('buyer');
                  showPopup('Signed out', 'You have been signed out of the seller dashboard.');
                }}
              >
                Sign out
              </button>
            </aside>
          </div>
        </section>
      )}

      {/* Seller Login / Signup Modal */}
      {showLogin && (
        <div className="ag-modal-backdrop" onClick={() => setShowLogin(false)}>
          <section
            className="ag-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="ag-modal-close" onClick={() => setShowLogin(false)}>
              ×
            </button>

            <div className="ag-modal-mark">✦</div>
            <h2>{authMode === 'login' ? 'Welcome back, seller.' : 'Join AgroGuide.'}</h2>
            <p className="ag-modal-message">
              {authMode === 'login'
                ? 'Sign in using your registered credentials.'
                : 'Create your seller account to list farming products.'}
            </p>

            {authMode === 'login' && (
              <div className="ag-demo-credentials">
                <strong>Demo credentials</strong>
                <span>Email: {DEMO_SELLER_EMAIL}</span>
                <span>Password: {DEMO_SELLER_PASSWORD}</span>
              </div>
            )}

            <form className="ag-login-form" onSubmit={authMode === 'login' ? handleLogin : handleSignup}>
              {authMode === 'signup' && (
                <label>
                  Full name
                  <input
                    type="text"
                    value={sellerFullName}
                    onChange={(e) => setSellerFullName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </label>

              <button className="ag-publish-button" type="submit">
                {authMode === 'login' ? 'Sign in to seller view ↗' : 'Create seller account ↗'}
              </button>
            </form>

            <p className="ag-auth-toggle">
              {authMode === 'login' ? 'Not registered yet? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login');
                  setEmail('');
                  setPassword('');
                  setSellerFullName('');
                }}
              >
                {authMode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </section>
        </div>
      )}

      {/* Message Dialog Modal */}
      {showMessage && (
        <div className="ag-modal-backdrop" onClick={() => setShowMessage(false)}>
          <section
            className="ag-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="ag-modal-close" onClick={() => setShowMessage(false)}>
              ×
            </button>
            <div className="ag-modal-mark">✓</div>
            <h2>{messageTitle}</h2>
            <p className="ag-modal-message">{messageText}</p>
            <button className="ag-modal-action" onClick={() => setShowMessage(false)}>
              Got it
            </button>
          </section>
        </div>
      )}

      {/* Direct Order, Rating & Margin Calculator Modals */}
      <OrderModal
        isOpen={Boolean(orderProduct)}
        onClose={() => setOrderProduct(null)}
        product={orderProduct}
      />

      <RateProductModal
        isOpen={Boolean(rateProductTarget)}
        onClose={() => setRateProductTarget(null)}
        product={rateProductTarget}
      />

      <MarginCalculatorModal
        isOpen={Boolean(calcTarget)}
        onClose={() => setCalcTarget(null)}
        product={calcTarget}
        distanceKm={calcTarget?.distanceKm || 15}
      />
    </main>
  );
}

export default Marketplace;
