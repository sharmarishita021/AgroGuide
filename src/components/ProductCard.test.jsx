
import React from 'react';

function ProductCard({ name, price }) {
  return (
    <div>
      <h3>{name}</h3>
      <p>₹{price}</p>
    </div>
  );
}

function ProductCardTest() {
  return (
    <div>
      <h2>Product Card Test</h2>

      <ProductCard name="Tomatoes" price={40} />

      <p>Expected product: Tomatoes</p>
      <p>Expected price: ₹40</p>
    </div>
  );
}

export default ProductCardTest;
