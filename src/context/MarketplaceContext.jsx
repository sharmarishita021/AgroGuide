import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_PRODUCTS } from '../data/marketplaceSeedData';
import { DISTRICTS_DATA } from '../data/localitiesData';

const MarketplaceContext = createContext(null);

const INITIAL_RFQS = [
  {
    id: 'RFQ-101',
    buyerName: 'Annapurna Kirana & Millets Store',
    buyerType: 'Kirana / Retail',
    commodity: 'Finger Millet (Ragi)',
    quantity: 25,
    unit: 'Quintal',
    targetPrice: 4150,
    location: 'Doddaballapura, Bengaluru Rural',
    status: 'Open for Bids',
    createdAt: 'Today'
  },
  {
    id: 'RFQ-102',
    buyerName: 'GreenLeaf Restaurant Collective',
    buyerType: 'HoReCa / Restaurant',
    commodity: 'Nati Tomato (Crate)',
    quantity: 40,
    unit: 'Quintal',
    targetPrice: 1900,
    location: 'Yelahanka / Bengaluru',
    status: 'Open for Bids',
    createdAt: 'Today'
  }
];

const INITIAL_POOLS = [
  {
    id: 'POOL-201',
    title: 'Bengaluru Rural Ragi FPO Pool',
    commodity: 'Finger Millet (Ragi)',
    district: 'Bengaluru Rural',
    targetQuintals: 50,
    pooledQuintals: 34,
    agreedRate: 4200,
    contributors: [
      { farmer: 'Nanjappa Gowda', quintals: 20 },
      { farmer: 'Manjunatha Gowda', quintals: 14 }
    ]
  },
  {
    id: 'POOL-202',
    title: 'Hoskote Rose Onion Export Lot',
    commodity: 'Bangalore Rose Onion',
    district: 'Bengaluru Rural',
    targetQuintals: 80,
    pooledQuintals: 52,
    agreedRate: 2650,
    contributors: [
      { farmer: 'Ramesh Babu R', quintals: 32 },
      { farmer: 'Srinivasamurthy', quintals: 20 }
    ]
  }
];

function loadMergedProducts() {
  try {
    const saved = localStorage.getItem('agri_marketplace_products');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingIds = new Set(parsed.map((p) => p.id));
        const missingSeed = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
        return missingSeed.length > 0 ? [...parsed, ...missingSeed] : parsed;
      }
    }
  } catch (e) {
    console.warn('Error reading products from localStorage:', e);
  }
  return INITIAL_PRODUCTS;
}

export function MarketplaceProvider({ children }) {
  const [products, setProducts] = useState(loadMergedProducts);

  // Buyer's selected locality for distance calculation
  const [buyerLocation, setBuyerLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('agri_buyer_location');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Error reading buyer location:', e);
    }
    return {
      stateId: 'KA',
      stateName: 'Karnataka',
      districtId: 'ka-bengaluru',
      districtName: 'Bengaluru Rural',
      lat: 13.2248,
      lon: 77.5756
    };
  });

  const [savedSchemes, setSavedSchemes] = useState(() => {
    try {
      const saved = localStorage.getItem('agri_saved_schemes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [rfqRequests, setRfqRequests] = useState(() => {
    try {
      const saved = localStorage.getItem('agri_rfq_requests');
      return saved ? JSON.parse(saved) : INITIAL_RFQS;
    } catch {
      return INITIAL_RFQS;
    }
  });

  const [fpoPools, setFpoPools] = useState(() => {
    try {
      const saved = localStorage.getItem('agri_fpo_pools');
      return saved ? JSON.parse(saved) : INITIAL_POOLS;
    } catch {
      return INITIAL_POOLS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('agri_marketplace_products', JSON.stringify(products));
    } catch (e) {
      console.warn('Failed to save products:', e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_buyer_location', JSON.stringify(buyerLocation));
    } catch (e) {
      console.warn('Failed to save buyer location:', e);
    }
  }, [buyerLocation]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_saved_schemes', JSON.stringify(savedSchemes));
    } catch (e) {
      console.warn('Failed to save schemes:', e);
    }
  }, [savedSchemes]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_rfq_requests', JSON.stringify(rfqRequests));
    } catch (e) {
      console.warn('Failed to save RFQs:', e);
    }
  }, [rfqRequests]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_fpo_pools', JSON.stringify(fpoPools));
    } catch (e) {
      console.warn('Failed to save FPO pools:', e);
    }
  }, [fpoPools]);

  // Cross-tab synchronization via storage event
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'agri_marketplace_products' && e.newValue) {
        try {
          setProducts(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const addProduct = (productData) => {
    const matchedDistrict = DISTRICTS_DATA.find(
      (d) =>
        d.id === productData.districtId ||
        d.name.toLowerCase() === (productData.district || '').toLowerCase()
    );

    const lat = Number(productData.lat) || (matchedDistrict ? matchedDistrict.lat : buyerLocation?.lat || 13.2248);
    const lon = Number(productData.lon) || (matchedDistrict ? matchedDistrict.lon : buyerLocation?.lon || 77.5756);
    const districtName = productData.district || (matchedDistrict ? matchedDistrict.name : 'Bengaluru Rural');
    const stateName = productData.state || (matchedDistrict ? matchedDistrict.stateName : 'Karnataka');
    const stateId = productData.stateId || (matchedDistrict ? matchedDistrict.stateId : 'KA');

    const newProduct = {
      id: 'prod-' + Date.now(),
      title: productData.title,
      category: productData.category || 'Grains & Cereals',
      price: Number(productData.price),
      unit: productData.unit || 'Kg',
      quantityAvailable: Number(productData.quantityAvailable) || 10,
      farmerName: productData.farmerName || 'Verified Local Farmer',
      farmName: productData.farmName || 'Green Field Farmland',
      district: districtName,
      districtId: matchedDistrict ? matchedDistrict.id : 'custom',
      state: stateName,
      stateId,
      lat,
      lon,
      phone: productData.phone || '+91 98765 00000',
      organicCertified: Boolean(productData.organicCertified),
      verifiedSeller: productData.verifiedSeller !== false,
      listingStatus: productData.listingStatus || 'Available',
      harvestDate: productData.harvestDate || 'Fresh Harvest 2026',
      imageUrl: productData.imageUrl || '',
      description:
        productData.description || 'Direct farm harvest produced with standard quality parameters.',
      rating: 5.0,
      reviewsCount: 1,
      reviews: [
        {
          id: 'rev-init-' + Date.now(),
          user: 'AgriQuality Assured',
          rating: 5,
          comment: 'New verified farm harvest listed directly by grower.',
          date: 'Just now'
        }
      ],
      createdAt: new Date().toISOString()
    };

    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const updateProductStatus = (productId, listingStatus) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, listingStatus } : p))
    );
  };

  const rateProduct = (productId, ratingVal, comment = '', reviewer = 'Verified Buyer') => {
    const numericRating = Math.max(1, Math.min(5, Number(ratingVal)));

    setProducts((prevProducts) =>
      prevProducts.map((p) => {
        if (p.id !== productId) return p;

        const currentReviews = p.reviews || [];
        const currentCount = p.reviewsCount || currentReviews.length || 0;
        const currentAvg = p.rating || 5;
        const updatedCount = currentCount + 1;
        const updatedAvg =
          Math.round(((currentAvg * currentCount + numericRating) / updatedCount) * 10) / 10;

        const newReviewObj = {
          id: 'rev-' + Date.now(),
          user: reviewer || 'Agri Buyer',
          rating: numericRating,
          comment: comment || 'Rated produce directly on AgroGuide.',
          date: 'Just now'
        };

        return {
          ...p,
          rating: updatedAvg,
          reviewsCount: updatedCount,
          reviews: [newReviewObj, ...currentReviews]
        };
      })
    );
  };

  const toggleSaveScheme = (schemeId) => {
    setSavedSchemes((prev) =>
      prev.includes(schemeId) ? prev.filter((id) => id !== schemeId) : [...prev, schemeId]
    );
  };

  const addRfqRequest = (rfq) => {
    const entry = {
      id: 'RFQ-' + Math.floor(200 + Math.random() * 800),
      status: 'Open for Bids',
      createdAt: 'Just now',
      ...rfq
    };
    setRfqRequests((prev) => [entry, ...prev]);
    return entry;
  };

  const contributeToPool = (poolId, farmerName, quintals) => {
    const qty = Number(quintals) || 0;
    if (qty <= 0) return;
    setFpoPools((prev) =>
      prev.map((pool) => {
        if (pool.id !== poolId) return pool;
        return {
          ...pool,
          pooledQuintals: pool.pooledQuintals + qty,
          contributors: [{ farmer: farmerName || 'Local Grower', quintals: qty }, ...pool.contributors]
        };
      })
    );
  };

  return (
    <MarketplaceContext.Provider
      value={{
        products,
        buyerLocation,
        setBuyerLocation,
        addProduct,
        updateProductStatus,
        rateProduct,
        savedSchemes,
        toggleSaveScheme,
        rfqRequests,
        addRfqRequest,
        fpoPools,
        contributeToPool
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return context;
}
