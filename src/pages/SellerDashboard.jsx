import React, { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../context/MarketplaceContext';
import SellerProfileBox from '../components/SellerProfileBox';

/**
 * SellerDashboard (Protected Route):
 * Renders just TWO boxes side by side:
 * - Box 1: Seller Profile + all their listings (Edit / Delete)
 * - Box 2: Add / Edit Produce Form (with regex validation)
 */
function SellerDashboard() {
  const {
    products,
    currentUser,
    addProduct,
    updateProduct,
    deleteProduct
  } = useMarketplace();

  const formRef = useRef(null);

  const emptyForm = {
    name: '',
    category: 'Vegetables',
    price: '',
    quantity: '',
    unit: 'kg',
    city: currentUser?.city || '',
    phone: currentUser?.phone || '',
    image: '',
    description: ''
  };

  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const myListings = useMemo(() => {
    if (!currentUser) return [];
    return products.filter((p) => p.sellerId === currentUser.id);
  }, [products, currentUser]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    const newErrors = {};
    const phoneRegex = /^[6-9]\d{9}$/;
    const cityRegex = /^[A-Za-z\s]{2,40}$/;

    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required.';
    }
    if (!formData.price || Number(formData.price) <= 0) {
      newErrors.price = 'Price must be greater than 0.';
    }
    if (!formData.quantity || Number(formData.quantity) <= 0) {
      newErrors.quantity = 'Quantity must be greater than 0.';
    }
    if (!cityRegex.test(formData.city.trim())) {
      newErrors.city = 'Enter a valid city name (letters only).';
    }
    if (!phoneRegex.test(formData.phone.trim())) {
      newErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    if (editingId) {
      updateProduct(editingId, formData);
      setEditingId(null);
    } else {
      addProduct(formData);
    }
    setFormData(emptyForm);
    setErrors({});
  }

  function handleEditClick(item) {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      category: item.category,
      price: String(item.price),
      quantity: String(item.quantity),
      unit: item.unit,
      city: item.city,
      phone: item.phone,
      image: item.image || '',
      description: item.description
    });
    setErrors({});
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setFormData(emptyForm);
    setErrors({});
  }

  function handleDeleteClick(item) {
    if (window.confirm(`Delete "${item.name}"?`)) {
      deleteProduct(item.id);
      if (editingId === item.id) handleCancelEdit();
    }
  }

  return (
    <section>
      <div className="page-nav-back">
        <Link to="/marketplace" className="back-link">

          ← Back to Buyer Mode
        </Link>
      </div>

      <div className="two-box-layout">
        {/* BOX 1: Seller Profile + Their Listings */}
        <SellerProfileBox
          seller={currentUser}
          sellerProducts={myListings}
          isOwner={true}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
        />

        {/* BOX 2: Add / Edit Product Form */}
        <div className="box-panel" ref={formRef}>
          <div className="card-head-row">
            <h3>{editingId ? 'Edit Listing' : 'Add New Listing'}</h3>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={handleCancelEdit}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Product Name *</label>
              <input
                name="name"
                type="text"
                placeholder="e.g. Organic Desi Tomatoes"
                value={formData.name}
                onChange={handleChange}
              />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Category *</label>
                <select name="category" value={formData.category} onChange={handleChange}>
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Grains">Grains</option>
                  <option value="Pulses">Pulses</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Unit *</label>
                <select name="unit" value={formData.unit} onChange={handleChange}>
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                  <option value="litre">litre</option>
                  <option value="dozen">dozen</option>
                  <option value="piece">piece</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Price (₹ INR) *</label>
                <input
                  name="price"
                  type="number"
                  placeholder="e.g. 40"
                  value={formData.price}
                  onChange={handleChange}
                />
                {errors.price && <span className="error-text">{errors.price}</span>}
              </div>

              <div className="form-group">
                <label>Quantity *</label>
                <input
                  name="quantity"
                  type="number"
                  placeholder="e.g. 100"
                  value={formData.quantity}
                  onChange={handleChange}
                />
                {errors.quantity && <span className="error-text">{errors.quantity}</span>}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>City *</label>
                <input
                  name="city"
                  type="text"
                  placeholder="e.g. Nashik"
                  value={formData.city}
                  onChange={handleChange}
                />
                {errors.city && <span className="error-text">{errors.city}</span>}
              </div>

              <div className="form-group">
                <label>Phone (10-digit) *</label>
                <input
                  name="phone"
                  type="tel"
                  placeholder="e.g. 9823012345"
                  value={formData.phone}
                  onChange={handleChange}
                />
                {errors.phone && <span className="error-text">{errors.phone}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Image URL (Optional)</label>
              <input
                name="image"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={formData.image}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Description *</label>
              <textarea
                name="description"
                rows="3"
                maxLength="300"
                placeholder="Harvest freshness, organic quality, packaging..."
                value={formData.description}
                onChange={handleChange}
              />
              {errors.description && <span className="error-text">{errors.description}</span>}
            </div>

            <button type="submit" className="btn-primary block-btn">
              {editingId ? 'Save Updates' : 'Publish Product'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default SellerDashboard;
