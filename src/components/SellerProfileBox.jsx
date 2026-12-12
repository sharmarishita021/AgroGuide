import React from 'react';
import { useMarketplace, FALLBACK_IMAGE } from '../context/MarketplaceContext';

function formatPrice(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

/**
 * SellerProfileBox:
 * Displays a seller's profile details along with ALL of their listings.
 * - When `isOwner` is true (Seller Mode), shows Edit & Delete buttons.
 * - When `isOwner` is false (Buyer "View Seller" page), shows Call Seller button.
 */
function SellerProfileBox({ seller, sellerProducts, isOwner = false, onEdit, onDelete }) {
  const { getSellerRating, logoutUser } = useMarketplace();
  const rating = getSellerRating(seller.id);

  const initials = (seller.name || 'S')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="box-panel">
      {/* Seller Profile Header */}
      <div className="profile-header">
        <div className="avatar-circle">{initials}</div>
        <div className="profile-meta">
          <div className="profile-title-row">
            <h2>{seller.name}</h2>
            {isOwner && (
              <button type="button" className="btn-outline-danger" onClick={logoutUser}>
                Logout
              </button>
            )}
          </div>
          <p className="muted-text">{seller.farmName || `${seller.name}'s Farm`}</p>
          <div className="profile-tags">
            <span className="city-pill">{seller.city}</span>
            <span className="rating-tag">
              {rating.average ? `★ ${rating.average} (${rating.count} reviews)` : 'New Seller'}
            </span>
          </div>
        </div>
      </div>

      {/* Contact Details */}
      <div className="profile-contact-grid">
        <div>
          <span className="label-sm">Phone</span>
          <strong>{seller.phone || 'Not provided'}</strong>
        </div>
        <div>
          <span className="label-sm">Email</span>
          <strong>{seller.email || 'Not provided'}</strong>
        </div>
      </div>

      {!isOwner && seller.phone && (
        <a href={`tel:${seller.phone}`} className="btn-primary block-btn">
          Call {seller.name} ({seller.phone})
        </a>
      )}

      {/* Seller Listings Inside Seller Profile */}
      <div className="profile-listings-section">
        <h3>Listings by {seller.name} ({sellerProducts.length})</h3>

        {sellerProducts.length === 0 ? (
          <p className="muted-text">No active listings yet.</p>
        ) : (
          <div className="listings-stack">
            {sellerProducts.map((item) => (
              <div key={item.id} className="listing-row">
                <img
                  src={item.image || FALLBACK_IMAGE}
                  alt={item.name}
                  className="listing-thumb"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = FALLBACK_IMAGE;
                  }}
                />
                <div className="listing-info">
                  <div className="listing-top">
                    <strong>{item.name}</strong>
                    <span className="badge-subtle">{item.category}</span>
                  </div>
                  <div className="listing-sub">
                    <span>{formatPrice(item.price)} / {item.unit}</span>
                    <span>• Stock: {item.quantity} {item.unit}</span>
                    <span>• {item.city}</span>
                  </div>
                  <p className="listing-desc">{item.description}</p>

                  {isOwner && (
                    <div className="row-actions">
                      <button type="button" className="btn-secondary" onClick={() => onEdit(item)}>
                        Edit
                      </button>
                      <button type="button" className="btn-outline-danger" onClick={() => onDelete(item)}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SellerProfileBox;
