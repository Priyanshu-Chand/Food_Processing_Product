import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiBell, FiBox, FiCpu, FiDroplet, FiHome, FiLogOut, FiPackage, FiPieChart, FiSearch } from 'react-icons/fi';
import Sidebar from '../components/Sidebar';
import ThemeToggle from '../components/ThemeToggle';
import { clearAuthToken, getAuthToken } from '../lib/adminAuth';
import { apiRequest } from '../lib/api';

const pageMeta = {
  '/admin/dashboard': {
    title: 'Growth Dashboard',
    summary: 'Track sales momentum, top-performing products, and platform health.',
  },
  '/admin/products': {
    title: 'Product Catalog Manager',
    summary: 'Review direct-to-customer products, pricing, positioning, and launch readiness.',
  },
  '/admin/inventory': {
    title: 'Inventory Control',
    summary: 'Monitor raw materials, finished goods, and expiry-driven waste risk.',
  },
  '/admin/ai-generator': {
    title: 'AI Description Studio',
    summary: 'Generate richer product stories for modern direct-to-customer selling.',
  },
  '/admin/packaging': {
    title: 'Packaging Research',
    summary: 'Compare premium organic packaging directions for core product lines.',
  },
  '/admin/economics': {
    title: 'Unit Economics',
    summary: 'Calculate product profitability with visual cost breakdowns.',
  },
};

const mobileLinks = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: FiHome },
  { label: 'Products', to: '/admin/products', icon: FiBox },
  { label: 'Inventory', to: '/admin/inventory', icon: FiDroplet },
  { label: 'AI', to: '/admin/ai-generator', icon: FiCpu },
  { label: 'Packaging', to: '/admin/packaging', icon: FiPackage },
  { label: 'Economics', to: '/admin/economics', icon: FiPieChart },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const meta = pageMeta[location.pathname] ?? pageMeta['/admin/dashboard'];
  const [authStatus, setAuthStatus] = useState(() => (getAuthToken() ? 'checking' : 'unauthenticated'));

  useEffect(() => {
    if (!getAuthToken()) {
      setAuthStatus('unauthenticated');
      return;
    }

    const verifyAdmin = async () => {
      try {
        await apiRequest('/auth/verify', { auth: true });
        setAuthStatus('authenticated');
      } catch {
        setAuthStatus('unauthenticated');
      }
    };

    verifyAdmin();
  }, []);

  const handleLogout = () => {
    clearAuthToken();
    navigate('/login', { replace: true });
  };

  if (authStatus === 'unauthenticated') {
    return <Navigate replace to="/login" />;
  }

  if (authStatus === 'checking') {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-5 text-center text-ink">
        <div className="glass-card p-6">
          <p className="subtle-label">HimShakti Admin</p>
          <h1 className="mt-2 font-display text-3xl text-primary">Checking admin access</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-ink">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-h-screen flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-white/50 bg-background/80 backdrop-blur-xl">
            <div className="flex flex-col gap-4 px-5 py-4 md:px-8 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary/70">
                  HimShakti Admin
                </p>
                <h1 className="font-display text-3xl text-primary">{meta.title}</h1>
                <p className="max-w-2xl text-sm text-ink/70">{meta.summary}</p>
              </div>
              <div className="flex items-center gap-3">
                <ThemeToggle compact />
                <label className="glass-card flex min-w-[220px] items-center gap-2 px-4 py-3 text-sm text-ink/60">
                  <FiSearch className="text-base text-primary" />
                  <input
                    className="w-full bg-transparent outline-none placeholder:text-ink/40"
                    placeholder="Search modules, products..."
                    type="text"
                  />
                </label>
                <button className="glass-card grid h-11 w-11 place-items-center text-primary transition hover:-translate-y-0.5">
                  <FiBell />
                </button>
                <button
                  className="glass-card inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold text-primary transition hover:-translate-y-0.5"
                  onClick={handleLogout}
                  type="button"
                >
                  <FiLogOut />
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-5 py-6 md:px-8">
            <nav className="mb-6 flex gap-2 overflow-x-auto pb-2 lg:hidden">
              {mobileLinks.map(({ label, to, icon: Icon }) => (
                <NavLink
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-primary text-white shadow-lg shadow-primary/20'
                        : 'bg-white/70 text-primary hover:bg-white'
                    }`
                  }
                  key={label}
                  to={to}
                >
                  <Icon />
                  {label}
                </NavLink>
              ))}
            </nav>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
