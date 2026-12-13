import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMarketplace } from '../context/MarketplaceContext';
import SellerProfileBox from '../components/SellerProfileBox';

/**
 * ViewSellerPage:
 * Opened when a buyer clicks "View Seller" on any product card.
 * Displays that seller's profile and all of their active listings.
 */
function ViewSellerPage() {
  const { sellerId } = useParams();
  const { sellers, products } = useMarketplace();

  const sellerProducts = useMemo(() => {
    return products.filter((p) => p.sellerId === sellerId);
  }, [products, sellerId]);

  const seller = useMemo(() => {
    const found = sellers.find((s) => s.id === sellerId);
    if (found) return found;

    if (sellerProducts.length > 0) {
      const first = sellerProducts[0];
      return {
        id: sellerId,
        name: first.sellerName,
        farmName: `${first.sellerName}'s Farm`,
        city: first.city,
        phone: first.phone,
        email: ''
      };
    }
    return null;
  }, [sellers, sellerId, sellerProducts]);

  return (
    <section className="view-seller-wrap">
      <div className="page-nav-back">
       <Link to="/marketplace" className="back-link">

          ← Back to Buyer Mode
        </Link>
      </div>

      {!seller ? (
        <div className="box-panel empty-state">
          <p className="muted-text">Seller profile not found.</p>
         <Link to="/marketplace" className="btn-primary">
            Back to Buyer Mode
          </Link>
        </div>
      ) : (
        <SellerProfileBox
          seller={seller}
          sellerProducts={sellerProducts}
          isOwner={false}
        />
      )}
    </section>
  );
}

export default ViewSellerPage;
