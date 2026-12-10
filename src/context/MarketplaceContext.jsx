import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

const SAMPLE_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Organic Desi Tomatoes',
    category: 'Vegetables',
    price: 35,
    quantity: 150,
    unit: 'kg',
    city: 'Nashik',
    sellerId: 'seller-ramesh',
    sellerName: 'Ramesh Patil',
    phone: '9823012345',
    description: 'Vine-ripened organic tomatoes grown without chemical pesticides.',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'prod-2',
    name: 'Sharbati Golden Wheat',
    category: 'Grains',
    price: 2400,
    quantity: 40,
    unit: 'quintal',
    city: 'Ludhiana',
    sellerId: 'seller-gurpreet',
    sellerName: 'Gurpreet Singh',
    phone: '9876543210',
    description: 'Sun-dried clean Sharbati wheat grains suitable for soft rotis.',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'prod-3',
    name: 'Ratnagiri Alphonso Mangoes',
    category: 'Fruits',
    price: 850,
    quantity: 35,
    unit: 'dozen',
    city: 'Ratnagiri',
    sellerId: 'seller-santosh',
    sellerName: 'Santosh Sawant',
    phone: '9819234567',
    description: 'GI-tagged Ratnagiri Hapus mangoes direct from coastal orchards.',
    image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'prod-4',
    name: 'Pure Desi A2 Cow Milk',
    category: 'Dairy',
    price: 75,
    quantity: 60,
    unit: 'litre',
    city: 'Anand',
    sellerId: 'seller-balram',
    sellerName: 'Balram Dairy',
    phone: '9898123456',
    description: 'Fresh morning raw Gir cow A2 milk. Pure and unadulterated.',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'prod-5',
    name: 'Fresh Red Onions',
    category: 'Vegetables',
    price: 28,
    quantity: 300,
    unit: 'kg',
    city: 'Pune',
    sellerId: 'seller-tukaram',
    sellerName: 'Tukaram Shinde',
    phone: '9822987654',
    description: 'Crisp, tight-skinned red onions with long shelf life.',
    image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'prod-6',
    name: 'Unpolished Toor Dal',
    category: 'Pulses',
    price: 145,
    quantity: 80,
    unit: 'kg',
    city: 'Kalaburagi',
    sellerId: 'seller-mallikarjun',
    sellerName: 'Mallikarjun Agro',
    phone: '9945012345',
    description: 'Traditional unpolished red gram dal with natural earthy flavor.',
    image: 'https://images.unsplash.com/photo-1585994192701-f1a505c817ea?auto=format&fit=crop&w=600&q=80'
  }
];

const SAMPLE_SELLERS = [
  {
    id: 'seller-ramesh',
    name: 'Ramesh Patil',
    farmName: 'Patil Organic Farm',
    email: 'ramesh@agro.com',
    password: '123456',
    city: 'Nashik',
    phone: '9823012345'
  },
  {
    id: 'seller-gurpreet',
    name: 'Gurpreet Singh',
    farmName: 'Punjab Grain Fields',
    email: 'gurpreet@agro.com',
    password: '123456',
    city: 'Ludhiana',
    phone: '9876543210'
  },
  {
    id: 'seller-santosh',
    name: 'Santosh Sawant',
    farmName: 'Konkan Mango Orchard',
    email: 'santosh@agro.com',
    password: '123456',
    city: 'Ratnagiri',
    phone: '9819234567'
  },
  {
    id: 'seller-balram',
    name: 'Balram Dairy',
    farmName: 'Balram Gir Gaushala',
    email: 'balram@agro.com',
    password: '123456',
    city: 'Anand',
    phone: '9898123456'
  },
  {
    id: 'seller-tukaram',
    name: 'Tukaram Shinde',
    farmName: 'Shinde Agro Cluster',
    email: 'tukaram@agro.com',
    password: '123456',
    city: 'Pune',
    phone: '9822987654'
  },
  {
    id: 'seller-mallikarjun',
    name: 'Mallikarjun Agro',
    farmName: 'Gulbarga Pulse Farms',
    email: 'mallikarjun@agro.com',
    password: '123456',
    city: 'Kalaburagi',
    phone: '9945012345'
  }
];

const SAMPLE_REVIEWS = [
  { id: 'rev-1', sellerId: 'seller-ramesh', rating: 5, comment: 'Very fresh tomatoes.' },
  { id: 'rev-2', sellerId: 'seller-gurpreet', rating: 5, comment: 'Clean wheat grains.' },
  { id: 'rev-3', sellerId: 'seller-santosh', rating: 5, comment: 'Sweet authentic Alphonso.' },
  { id: 'rev-4', sellerId: 'seller-balram', rating: 4, comment: 'Pure A2 milk.' },
  { id: 'rev-5', sellerId: 'seller-tukaram', rating: 5, comment: 'Good quality onions.' },
  { id: 'rev-6', sellerId: 'seller-mallikarjun', rating: 5, comment: 'Great unpolished toor dal.' }
];

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=600&q=80';

const MarketplaceContext = createContext(null);

export function MarketplaceProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [notice, setNotice] = useState('');

  // Mandi JSON API state
  const [mandiCrops, setMandiCrops] = useState([]);
  const [mandiLoading, setMandiLoading] = useState(true);
  const [mandiError, setMandiError] = useState('');

  const showNotice = useCallback((msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  }, []);

  // Helper to safely read arrays from localStorage (prevents blank screen on bad data)
  function readLocalArray(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const clean = parsed.filter((item) => item && typeof item === 'object');
        if (clean.length > 0) return clean;
      }
    } catch (err) {
      console.error(`Invalid localStorage data for ${key}:`, err);
    }
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }

  // 1. Load data from localStorage on mount
  useEffect(() => {
    setProducts(readLocalArray('agroguide_products', SAMPLE_PRODUCTS));
    setSellers(readLocalArray('agroguide_sellers', SAMPLE_SELLERS));
    setReviews(readLocalArray('agroguide_reviews', SAMPLE_REVIEWS));

    try {
      const savedUser = localStorage.getItem('agroguide_current_user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        if (parsedUser && typeof parsedUser === 'object' && parsedUser.id && parsedUser.name) {
          setCurrentUser(parsedUser);
        } else {
          localStorage.removeItem('agroguide_current_user');
        }
      }
    } catch (err) {
      console.error('Invalid user session in localStorage:', err);
      localStorage.removeItem('agroguide_current_user');
    }
  }, []);

  // 2. Fetch Mandi JSON API normally using fetch() with error handling
  const fetchMandiPrices = useCallback(async () => {
    setMandiLoading(true);
    setMandiError('');
    try {
      const response = await fetch('/mandiPrices.json');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch Mandi prices.`);
      }
      const data = await response.json();
      setMandiCrops(data.crops || []);
    } catch (err) {
      setMandiError(err.message || 'Unable to load Mandi prices.');
    } finally {
      setMandiLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMandiPrices();
  }, [fetchMandiPrices]);

  // 3. Persist changes to localStorage
  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('agroguide_products', JSON.stringify(products));
    }
  }, [products]);

  useEffect(() => {
    if (sellers.length > 0) {
      localStorage.setItem('agroguide_sellers', JSON.stringify(sellers));
    }
  }, [sellers]);

  useEffect(() => {
    if (reviews.length > 0) {
      localStorage.setItem('agroguide_reviews', JSON.stringify(reviews));
    }
  }, [reviews]);

  // 4. Register (handles "User already exists") & Login (checks if user is registered)
  const registerUser = useCallback(
    ({ name, farmName, email, password, city, phone }) => {
      const cleanEmail = email.trim().toLowerCase();
      const existingUser = sellers.find(
        (s) => (s.email || '').toLowerCase() === cleanEmail
      );

      if (existingUser) {
        return {
          ok: false,
          error: 'User already exists with this email. Please login instead.'
        };
      }

      const newUser = {
        id: 'seller-' + Date.now(),
        name: name.trim(),
        farmName: farmName.trim() || `${name.trim()}'s Farm`,
        email: cleanEmail,
        password,
        city: city.trim(),
        phone: phone.trim()
      };

      const nextSellers = [...sellers, newUser];
      setSellers(nextSellers);
      localStorage.setItem('agroguide_sellers', JSON.stringify(nextSellers));

      const session = {
        id: newUser.id,
        name: newUser.name,
        farmName: newUser.farmName,
        email: newUser.email,
        city: newUser.city,
        phone: newUser.phone
      };
      setCurrentUser(session);
      localStorage.setItem('agroguide_current_user', JSON.stringify(session));
      showNotice(`Account created! Welcome, ${session.name}.`);
      return { ok: true };
    },
    [sellers, showNotice]
  );

  const loginUser = useCallback(
    ({ email, password }) => {
      const cleanEmail = email.trim().toLowerCase();
      const found = sellers.find((s) => (s.email || '').toLowerCase() === cleanEmail);

      if (!found) {
        return {
          ok: false,
          error: 'User is not registered. Please create an account first.'
        };
      }

      if (found.password !== password) {
        return {
          ok: false,
          error: 'Incorrect password. Please check and try again.'
        };
      }

      const session = {
        id: found.id,
        name: found.name,
        farmName: found.farmName || `${found.name}'s Farm`,
        email: found.email,
        city: found.city,
        phone: found.phone || ''
      };
      setCurrentUser(session);
      localStorage.setItem('agroguide_current_user', JSON.stringify(session));
      showNotice(`Welcome back, ${session.name}.`);
      return { ok: true };
    },
    [sellers, showNotice]
  );

  const logoutUser = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem('agroguide_current_user');
    showNotice('Logged out.');
  }, [showNotice]);

  // 5. Product CRUD
  const addProduct = useCallback(
    (formValues) => {
      if (!currentUser) return false;
      const newProduct = {
        id: 'prod-' + Date.now(),
        name: formValues.name.trim(),
        category: formValues.category,
        price: Number(formValues.price),
        quantity: Number(formValues.quantity),
        unit: formValues.unit,
        city: formValues.city.trim(),
        phone: formValues.phone.trim(),
        description: formValues.description.trim(),
        image: formValues.image.trim() || FALLBACK_IMAGE,
        sellerId: currentUser.id,
        sellerName: currentUser.name
      };
      setProducts((prev) => [newProduct, ...prev]);
      showNotice('Listing published.');
      return true;
    },
    [currentUser, showNotice]
  );

  const updateProduct = useCallback(
    (id, formValues) => {
      if (!currentUser) return false;
      setProducts((prev) =>
        prev.map((item) => {
          if (item.id === id && item.sellerId === currentUser.id) {
            return {
              ...item,
              name: formValues.name.trim(),
              category: formValues.category,
              price: Number(formValues.price),
              quantity: Number(formValues.quantity),
              unit: formValues.unit,
              city: formValues.city.trim(),
              phone: formValues.phone.trim(),
              description: formValues.description.trim(),
              image: formValues.image.trim() || FALLBACK_IMAGE
            };
          }
          return item;
        })
      );
      showNotice('Listing updated.');
      return true;
    },
    [currentUser, showNotice]
  );

  const deleteProduct = useCallback(
    (id) => {
      if (!currentUser) return false;
      setProducts((prev) =>
        prev.filter((item) => !(item.id === id && item.sellerId === currentUser.id))
      );
      showNotice('Listing deleted.');
      return true;
    },
    [currentUser, showNotice]
  );

  // 6. Seller Ratings & Helper
  const addReview = useCallback(
    ({ sellerId, sellerName, rating, comment }) => {
      const newRev = {
        id: 'rev-' + Date.now(),
        sellerId,
        rating: Number(rating),
        comment: comment.trim()
      };
      setReviews((prev) => [newRev, ...prev]);
      showNotice(`Rating submitted for ${sellerName}.`);
    },
    [showNotice]
  );

  const getSellerRating = useCallback(
    (sellerId) => {
      const list = reviews.filter((r) => r.sellerId === sellerId);
      if (list.length === 0) return { average: null, count: 0 };
      const sum = list.reduce((acc, r) => acc + Number(r.rating), 0);
      return {
        average: (sum / list.length).toFixed(1),
        count: list.length
      };
    },
    [reviews]
  );

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalSellers = new Set(products.map((p) => p.sellerId)).size;
    let avgRating = '0.0';
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + Number(r.rating), 0);
      avgRating = (sum / reviews.length).toFixed(1);
    }
    return { totalProducts, totalSellers, avgRating };
  }, [products, reviews]);

  return (
    <MarketplaceContext.Provider
      value={{
        products,
        sellers,
        currentUser,
        notice,
        setNotice,
        stats,
        mandiCrops,
        mandiLoading,
        mandiError,
        fetchMandiPrices,
        registerUser,
        loginUser,
        logoutUser,
        addProduct,
        updateProduct,
        deleteProduct,
        addReview,
        getSellerRating
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  return useContext(MarketplaceContext);
}
