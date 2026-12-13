import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import ErrorState from '../components/ErrorState';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';
import CartSnackbar from '../components/CartSnackbar';
import useApiResource from '../hooks/useApiResource';
import useCart from '../hooks/useCart';

export default function Products() {
  const { data: products, isLoading, error, refetch } = useApiResource('/public/products', []);
  const [quantities, setQuantities] = useState({});
  const { addItem, items, itemCount, removeItem, updateQuantity: updateCartQuantity } = useCart();
  const [lastAddedProduct, setLastAddedProduct] = useState('');

  useEffect(() => {
    setQuantities((previous) =>
      Object.fromEntries(products.map((product) => [product.id, previous[product.id] ?? 1])),
    );
  }, [products]);

  const updateQuantity = (product, delta) => {
    const cartItem = items.find((item) => item.id === product.id);
    if (cartItem) {
      const nextQuantity = cartItem.quantity + delta;
      if (nextQuantity <= 0) removeItem(product.id);
      else updateCartQuantity(product.id, nextQuantity);
      return;
    }
    setQuantities((previous) => ({
      ...previous,
      [product.id]: Math.max(1, (previous[product.id] ?? 1) + delta),
    }));
  };

  const orderProduct = (product) => {
    if (items.some((item) => item.id === product.id)) {
      setLastAddedProduct(product.name);
      return;
    }
    const quantity = quantities[product.id] ?? 1;
    addItem(product, quantity);
    setLastAddedProduct(product.name);
  };

  if (isLoading) {
    return (
      <div className="section-shell py-10 md:py-14">
        <Loader message="Loading products from the backend catalog." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="section-shell py-10 md:py-14">
        <ErrorState message={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="section-shell pb-20 pt-10 md:pt-14">
      <motion.section
        className="glass-card bg-hero p-6 md:p-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="subtle-label">Customer Catalog</p>
        <h1 className="mt-3 font-display text-4xl text-primary md:text-5xl">
          Explore HimShakti products and build your order.
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-ink/72">
          This public catalog is designed for customers only. It focuses on discovery, product trust,
          quantity selection, a verified total, and a clear checkout before the order reaches HimShakti.
        </p>
      </motion.section>

      <section className="mt-10">
        {products.length === 0 ? <div className="glass-card p-10 text-center"><h2 className="text-2xl font-semibold text-primary">No products yet. Add your first product.</h2><p className="mt-3 text-sm text-ink/65">The catalog is waiting for its first live product.</p></div> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              onDecrease={() => updateQuantity(product, -1)}
              onIncrease={() => updateQuantity(product, 1)}
              onOrder={() => orderProduct(product)}
              product={product}
              quantity={items.find((item) => item.id === product.id)?.quantity ?? quantities[product.id] ?? 1}
              isInCart={items.some((item) => item.id === product.id)}
            />
          ))}
        </div>}
      </section>
      <CartSnackbar itemCount={itemCount} onDismiss={() => setLastAddedProduct('')} productName={lastAddedProduct} />
    </div>
  );
}
