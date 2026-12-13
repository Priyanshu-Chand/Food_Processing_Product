import { lazy, Suspense } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import PublicRoute from './components/PublicRoute';
import AdminLayout from './layouts/AdminLayout';
import CustomerLayout from './layouts/CustomerLayout';
import Loader from './components/Loader';

const Home = lazy(() => import('./pages/Home'));
const Contact = lazy(() => import('./pages/Contact'));
const Products = lazy(() => import('./pages/Products'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AdminProducts = lazy(() => import('./pages/AdminProducts'));
const Login = lazy(() => import('./pages/Login'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const Register = lazy(() => import('./pages/Register'));
const GoogleAuthSuccess = lazy(() => import('./pages/GoogleAuthSuccess'));
const Inventory = lazy(() => import('./pages/Inventory'));
const Generator = lazy(() => import('./pages/Generator'));
const Packaging = lazy(() => import('./pages/Packaging'));
const Economics = lazy(() => import('./pages/Economics'));
const Checkout = lazy(() => import('./pages/Checkout'));
const AdminOrders = lazy(() => import('./pages/AdminOrders'));

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <p className="text-sm uppercase tracking-[0.4em] text-primary/70">Route not found</p>
      <h1 className="font-display text-4xl text-primary">Let&apos;s head back to the mountains.</h1>
      <NavLink className="rounded-full bg-primary px-5 py-3 font-semibold text-white" to="/">
        Return Home
      </NavLink>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center"><Loader message="Loading workspace..." /></div>}>
    <Routes>
      <Route path="/" element={<CustomerLayout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Products />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="product/:id" element={<Navigate replace to="/products" />} />
        <Route path="contact" element={<Contact />} />
      </Route>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/auth/google/success" element={<GoogleAuthSuccess />} />
      <Route path="/admin/login" element={<PublicRoute><AdminLogin /></PublicRoute>} />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Navigate replace to="/admin/dashboard" />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="ai-generator" element={<Generator />} />
        <Route path="packaging" element={<Packaging />} />
        <Route path="economics" element={<Economics />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="users" element={<Navigate replace to="/admin/dashboard" />} />
      </Route>
      <Route element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/packaging" element={<Packaging />} />
        <Route path="/generator" element={<Generator />} />
        <Route path="/profile" element={<Navigate replace to="/dashboard" />} />
        <Route path="/settings" element={<Navigate replace to="/dashboard" />} />
        <Route path="/home" element={<Navigate replace to="/dashboard" />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
