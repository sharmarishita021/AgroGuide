import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMarketplace } from '../context/MarketplaceContext';

/**
 * ProtectedRoute:
 * Checks if a seller is logged in.
 * If not logged in, redirects to /login using React Router's <Navigate>.
 */
function ProtectedRoute({ children }) {
  const { currentUser } = useMarketplace();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}

export default ProtectedRoute;
