import { motion } from 'framer-motion';
import { Link, NavLink } from 'react-router-dom';
import { FiArrowRight, FiGrid, FiLock, FiMessageCircle, FiShoppingBag } from 'react-icons/fi';
import ThemeToggle from './ThemeToggle';
import useCart from '../hooks/useCart';
import useAuth from '../hooks/useAuth';

export default function Navbar() {
  const { itemCount } = useCart();
  const { status, user } = useAuth();
  const isAdmin = user?.role === 'admin';
  return (
    <motion.header
      className="sticky top-0 z-30 border-b border-white/50 bg-background/80 backdrop-blur-xl"
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="section-shell flex items-center justify-between gap-4 py-4">
        <Link className="flex items-center gap-3" to="/">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-lg font-bold text-white shadow-lg shadow-primary/20">
            HS
          </div>
          <div>
            <p className="font-display text-2xl leading-none text-primary">HimShakti</p>
            <p className="text-xs uppercase tracking-[0.35em] text-primary/65">Digital Growth</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLink className="text-sm font-semibold text-ink/75 transition hover:text-primary" to="/">
            Home
          </NavLink>
          <NavLink className="text-sm font-semibold text-ink/75 transition hover:text-primary" to="/products">
            Products
          </NavLink>
          <NavLink className="text-sm font-semibold text-ink/75 transition hover:text-primary" to="/contact">
            Contact
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          {isAdmin ? (
            <NavLink className="hidden items-center gap-2 rounded-full border border-primary/15 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/5 lg:inline-flex" to="/admin/dashboard"><FiGrid />Admin Panel</NavLink>
          ) : status === 'unauthenticated' ? (
            <NavLink className="hidden items-center gap-2 rounded-full border border-primary/15 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/5 lg:inline-flex" to="/admin/login"><FiLock />Admin login</NavLink>
          ) : null}
          <NavLink className="relative hidden items-center gap-2 rounded-full border border-primary/15 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/5 sm:inline-flex" to="/checkout">
            <FiShoppingBag />
            Order list
            {itemCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] text-white">{itemCount}</span> : null}
          </NavLink>
          <NavLink
            className="hidden rounded-full border border-primary/15 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/5 lg:inline-flex"
            to="/products"
          >
            Explore Products
          </NavLink>
          {itemCount > 0 ? (
            <NavLink
              className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:-translate-y-0.5"
              to="/checkout"
            >
              <FiShoppingBag />
              Proceed to checkout
              <FiArrowRight />
            </NavLink>
          ) : (
            <button
              className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-ink/25 px-4 py-2.5 text-sm font-semibold text-white/80"
              disabled
              title="Add a product before proceeding to checkout."
              type="button"
            >
              <FiMessageCircle />
              Add products first
              <FiArrowRight />
            </button>
          )}
        </div>
      </div>
    </motion.header>
  );
}
