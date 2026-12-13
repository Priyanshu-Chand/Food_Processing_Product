import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import Loader from '../components/Loader';
import Toast from '../components/Toast';
import { apiRequest } from '../services/api';

const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
const currency = (value) => `Rs ${Number(value || 0).toFixed(2)}`;

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest('/admin/orders', { auth: true });
      setOrders(response.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, orderStatus) => {
    setUpdatingId(id);
    setError('');
    try {
      const response = await apiRequest(`/admin/orders/${id}/status`, { method: 'PATCH', auth: true, body: JSON.stringify({ orderStatus }) });
      setOrders((current) => current.map((order) => order.id === id ? response.data : order));
      setNotice('Order status updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingId('');
    }
  };

  if (loading) return <Loader message="Loading customer orders..." />;
  if (error && orders.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <section>
      <Toast message={notice || error} onDismiss={() => { setNotice(''); setError(''); }} variant={notice ? 'success' : 'error'} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="subtle-label">Fulfilment queue</p><h2 className="mt-2 text-3xl font-semibold text-primary">Customer orders</h2><p className="mt-2 text-sm text-ink/70">Orders are saved with server-calculated totals. Customer and owner invoices are emailed when SMTP is configured.</p></div><Button onClick={load} variant="secondary"><FiRefreshCw />Refresh</Button></div>
      {orders.length === 0 ? <div className="glass-card p-10 text-center text-ink/70">No customer orders yet.</div> : <div className="space-y-5">{orders.map((order) => <article className="glass-card p-5 md:p-6" key={order.id}><div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between"><div><div className="flex flex-wrap items-center gap-3"><h3 className="text-xl font-semibold text-primary">{order.invoiceNumber}</h3><span className="rounded-full bg-mist px-3 py-1 text-xs font-bold uppercase tracking-[0.15em] text-primary">{order.orderStatus}</span></div><p className="mt-2 text-sm text-ink/70">{new Date(order.createdAt).toLocaleString('en-IN')} · {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI'} · {currency(order.totalAmount)}</p><div className="mt-4 grid gap-2 text-sm text-ink/75"><p><strong className="text-primary">{order.customer.name}</strong> · {order.customer.phone} · {order.customer.email}</p><p>{order.customer.address}</p></div></div><label className="text-sm font-semibold text-primary">Order status<select className="mt-2 block rounded-xl border border-primary/15 bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary" disabled={updatingId === order.id} onChange={(event) => updateStatus(order.id, event.target.value)} value={order.orderStatus}>{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label></div><div className="mt-5 rounded-2xl bg-mist p-4 text-sm">{order.items.map((item) => <div className="flex justify-between gap-4 py-1" key={`${order.id}-${item.productId}`}><span>{item.name} ({item.weight}) × {item.quantity}</span><strong>{currency(item.lineTotal)}</strong></div>)}</div></article>)}</div>}
    </section>
  );
}
