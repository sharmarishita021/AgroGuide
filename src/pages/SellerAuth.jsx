import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useMarketplace } from '../context/MarketplaceContext';

function SellerAuth() {
  const { currentUser, loginUser, registerUser } = useMarketplace();
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef(null);

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
const redirectPath = location.state?.from || '/marketplace/seller';


  useEffect(() => {
    if (emailRef.current) {
      emailRef.current.focus();
    }
  }, [isRegister]);

  useEffect(() => {
    if (currentUser) {
      navigate(redirectPath, { replace: true });
    }
  }, [currentUser, navigate, redirectPath]);

  function validateForm() {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const nameRegex = /^[A-Za-z\s]{2,40}$/;
    const phoneRegex = /^[6-9]\d{9}$/;

    if (isRegister) {
      if (!nameRegex.test(name.trim())) {
        newErrors.name = 'Enter a valid name (letters only, 2-40 characters).';
      }
      if (!city.trim()) {
        newErrors.city = 'City is required.';
      }
      if (!phoneRegex.test(phone.trim())) {
        newErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
      }
    }

    if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    if (isRegister) {
      const res = registerUser({ name, farmName, email, password, city, phone });
      if (!res.ok) {
        setErrors({ form: res.error });
        return;
      }
    } else {
      const res = loginUser({ email, password });
      if (!res.ok) {
        setErrors({ form: res.error });
        return;
      }
    }

    navigate(redirectPath, { replace: true });
  }

  return (
    <section className="auth-container">
      <div className="page-nav-back">
      <Link to="/marketplace" className="back-link">

          ← Back to Buyer Mode
        </Link>
      </div>

      <div className="box-panel auth-panel">
        <div className="auth-heading">
          <span className="brand-mark">Seller Mode Access</span>
          <h2>{isRegister ? 'Create Seller Account' : 'Seller Login'}</h2>
          <p className="muted-text">
            {isRegister
              ? 'Register your farm profile to publish and manage listings.'
              : 'Login with your seller account to access Seller Mode.'}
          </p>
        </div>

        {!isRegister && (
          <div className="info-note">
            Demo Seller: <code>ramesh@agro.com</code> / <code>123456</code>
          </div>
        )}

        <div className="segmented-tabs">
          <button
            type="button"
            className={!isRegister ? 'seg-btn active' : 'seg-btn'}
            onClick={() => {
              setIsRegister(false);
              setErrors({});
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={isRegister ? 'seg-btn active' : 'seg-btn'}
            onClick={() => {
              setIsRegister(true);
              setErrors({});
            }}
          >
            Register
          </button>
        </div>

        {errors.form && <div className="alert-error">{errors.form}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <>
              <div className="form-group">
                <label>Farmer Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Patil"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label>Farm Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Patil Organic Farm"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    placeholder="e.g. Nashik"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  {errors.city && <span className="error-text">{errors.city}</span>}
                </div>

                <div className="form-group">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    placeholder="9823012345"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  {errors.phone && <span className="error-text">{errors.phone}</span>}
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email *</label>
            <input
              ref={emailRef}
              type="email"
              placeholder="ramesh@agro.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label>Password (min 6 characters) *</label>
            <input
              type="password"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>

          <button type="submit" className="btn-primary block-btn">
            {isRegister ? 'Register & Open Seller Mode' : 'Login to Seller Mode'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default SellerAuth;
