import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheckCircle, FiMail, FiMessageCircle, FiMinus, FiPlus, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import Button from '../components/Button';
import Toast from '../components/Toast';
import useApiResource from '../hooks/useApiResource';
import useCart from '../hooks/useCart';
import { apiRequest } from '../services/api';
import { buildOwnerOrderLink } from '../utils/whatsapp';

const formatCurrency = (value) => `Rs ${Number(value || 0).toFixed(2)}`;

export default function Checkout() {
  const { items, total, updateQuantity, removeItem, clearCart } = useCart();
  const { data: contact } = useApiResource('/public/contact', { whatsappNumber: '', upiId: '' });
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', address: '' });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const canCheckout = items.length > 0 && !isSubmitting;
  const upiLink = useMemo(() => {
    if (!receipt?.order || !contact.upiId) return '#';
    const params = new URLSearchParams({ pa: contact.upiId, pn: 'HimShakti', am: String(receipt.order.totalAmount), cu: 'INR', tn: receipt.order.invoiceNumber });
    return `upi://pay?${params.toString()}`;
  }, [contact.upiId, receipt]);

  const updateCustomer = (event) => setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submitOrder = async (event) => {
    event.preventDefault();
    if (!canCheckout) return;
    setError('');
    setIsSubmitting(true);
    try {
      const response = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((item) => ({ productId: item.id, quantity: item.quantity })),
          customer,
          paymentMethod,
        }),
      });
      setReceipt(response.data);
      clearCart();
    } catch (requestError) {
      setError(requestError.message || 'Unable to place your order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (receipt?.order) {
    const { order, emailDelivered } = receipt;
    const whatsappLink = buildOwnerOrderLink(order, contact.whatsappNumber);
    return (
      <div className="section-shell py-10 md:py-14">
        <section className="glass-card mx-auto max-w-3xl p-6 md:p-10">
          <FiCheckCircle className="text-5xl text-primary" />
          <p className="subtle-label mt-5">Order created</p>
          <h1 className="mt-3 font-display text-4xl text-primary">Your invoice is ready.</h1>
          <p className="mt-3 text-sm leading-7 text-ink/75">Invoice <strong>{order.invoiceNumber}</strong> has a verified total of <strong>{formatCurrency(order.totalAmount)}</strong>. Your order is recorded as pending until HimShakti confirms it.</p>

          <div className="mt-7 rounded-3xl bg-mist p-5 text-sm text-ink/80">
            <div className="flex justify-between gap-4"><span>Payment choice</span><strong>{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI'}</strong></div>
            {order.items.map((item) => <div className="mt-3 flex justify-between gap-4" key={item.productId}><span>{item.name} × {item.quantity}</span><span>{formatCurrency(item.lineTotal)}</span></div>)}
            <div className="mt-4 flex justify-between border-t border-primary/10 pt-4 font-bold text-primary"><span>Total</span><span>{formatCurrency(order.totalAmount)}</span></div>
          </div>

          <div className="mt-6 space-y-3 text-sm leading-6 text-ink/75">
            <p className="flex gap-2"><FiMail className="mt-1 shrink-0 text-primary" />{emailDelivered ? 'The invoice has been emailed to you and the HimShakti owner.' : 'The order is saved. Email delivery will be enabled once the business SMTP settings are configured.'}</p>
            <p className="flex gap-2"><FiMessageCircle className="mt-1 shrink-0 text-primary" />Tap the WhatsApp button below to hand the complete preparation invoice to the owner. WhatsApp requires this final customer confirmation; it cannot be sent automatically for free.</p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <a className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20" href={whatsappLink === '#' ? undefined : whatsappLink} rel="noreferrer" target="_blank"><FiMessageCircle />Send invoice to HimShakti on WhatsApp</a>
            {order.paymentMethod === 'upi' && contact.upiId ? <a className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-5 py-3 text-sm font-semibold text-primary" href={upiLink}>Pay {formatCurrency(order.totalAmount)} by UPI</a> : null}
            <Link className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-5 py-3 text-sm font-semibold text-primary" to="/products"><FiShoppingBag />Continue shopping</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="section-shell py-10 md:py-14">
      <Toast message={error} onDismiss={() => setError('')} />
      <div className="mb-8"><p className="subtle-label">Secure checkout</p><h1 className="section-title mt-3">Review your order before it reaches HimShakti.</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-ink/72">Prices and totals are recalculated by the server when you place the order. No payment information is collected or stored here.</p></div>
      {items.length === 0 ? <div className="glass-card p-10 text-center"><FiShoppingBag className="mx-auto text-4xl text-primary" /><h2 className="mt-4 text-2xl font-semibold text-primary">Your order list is empty.</h2><Link className="mt-5 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white" to="/products">Browse products</Link></div> : (
        <form className="grid gap-7 lg:grid-cols-[1.05fr_0.95fr]" onSubmit={submitOrder}>
          <section className="glass-card p-5 md:p-7"><h2 className="text-2xl font-semibold text-primary">Your items</h2><div className="mt-5 space-y-4">{items.map((item) => <div className="rounded-3xl bg-mist p-4" key={item.id}><div className="flex justify-between gap-4"><div><h3 className="font-semibold text-primary">{item.name}</h3><p className="mt-1 text-sm text-ink/65">{item.weight} · {formatCurrency(item.priceValue)} each</p></div><button aria-label={`Remove ${item.name}`} className="text-ink/55 hover:text-red-600" onClick={() => removeItem(item.id)} type="button"><FiTrash2 /></button></div><div className="mt-4 flex items-center justify-between"><div className="flex items-center gap-3 rounded-full bg-white px-2 py-1"><button aria-label="Decrease quantity" className="grid h-8 w-8 place-items-center rounded-full text-primary hover:bg-primary hover:text-white" onClick={() => updateQuantity(item.id, item.quantity - 1)} type="button"><FiMinus /></button><span className="w-6 text-center text-sm font-bold">{item.quantity}</span><button aria-label="Increase quantity" className="grid h-8 w-8 place-items-center rounded-full text-primary hover:bg-primary hover:text-white" onClick={() => updateQuantity(item.id, item.quantity + 1)} type="button"><FiPlus /></button></div><strong className="text-primary">{formatCurrency(item.priceValue * item.quantity)}</strong></div></div>)}</div><div className="mt-6 flex justify-between border-t border-primary/10 pt-5 text-lg font-bold text-primary"><span>Total</span><span>{formatCurrency(total)}</span></div></section>
          <section className="glass-card p-5 md:p-7"><h2 className="text-2xl font-semibold text-primary">Delivery & payment</h2><div className="mt-5 grid gap-4"><label className="text-sm font-semibold text-primary">Full name<input className="mt-2 w-full rounded-2xl border border-primary/15 bg-white px-4 py-3 font-normal text-ink outline-none focus:border-primary" name="name" onChange={updateCustomer} required value={customer.name} /></label><label className="text-sm font-semibold text-primary">Phone number<input className="mt-2 w-full rounded-2xl border border-primary/15 bg-white px-4 py-3 font-normal text-ink outline-none focus:border-primary" inputMode="tel" name="phone" onChange={updateCustomer} required value={customer.phone} /></label><label className="text-sm font-semibold text-primary">Email for invoice<input className="mt-2 w-full rounded-2xl border border-primary/15 bg-white px-4 py-3 font-normal text-ink outline-none focus:border-primary" name="email" onChange={updateCustomer} required type="email" value={customer.email} /></label><label className="text-sm font-semibold text-primary">Complete delivery address<textarea className="mt-2 min-h-28 w-full rounded-2xl border border-primary/15 bg-white px-4 py-3 font-normal text-ink outline-none focus:border-primary" name="address" onChange={updateCustomer} required value={customer.address} /></label></div><fieldset className="mt-6"><legend className="text-sm font-semibold text-primary">Payment method</legend><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={`cursor-pointer rounded-2xl border p-4 text-sm ${paymentMethod === 'cod' ? 'border-primary bg-mist' : 'border-primary/15 bg-white'}`}><input checked={paymentMethod === 'cod'} className="mr-2" name="payment" onChange={() => setPaymentMethod('cod')} type="radio" />Cash on Delivery</label><label className={`cursor-pointer rounded-2xl border p-4 text-sm ${paymentMethod === 'upi' ? 'border-primary bg-mist' : 'border-primary/15 bg-white'}`}><input checked={paymentMethod === 'upi'} className="mr-2" name="payment" onChange={() => setPaymentMethod('upi')} type="radio" />UPI payment</label></div>{paymentMethod === 'upi' ? <p className="mt-3 text-xs leading-5 text-ink/65">A UPI payment link is shown after the invoice is generated. Payment remains pending until confirmed by HimShakti.</p> : null}</fieldset><Button className="mt-7 w-full justify-center" disabled={!canCheckout} type="submit">{isSubmitting ? 'Creating invoice…' : 'Create order & invoice'}</Button></section>
        </form>
      )}
    </div>
  );
}
