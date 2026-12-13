import { FiCheckCircle, FiX } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function CartSnackbar({ itemCount, productName, onDismiss }) {
  if (!productName) return null;

  return (
    <div aria-live="polite" className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center gap-3 rounded-2xl border border-primary/15 bg-white/95 p-3 shadow-2xl shadow-primary/20 backdrop-blur-xl md:w-auto md:flex-nowrap" role="status">
      <FiCheckCircle className="shrink-0 text-xl text-primary" />
      <p className="min-w-0 flex-1 text-sm font-semibold text-ink"><span className="text-primary">{productName}</span> added to your order.</p>
      <Link className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white" to="/checkout">Review order ({itemCount})</Link>
      <button aria-label="Dismiss added-to-cart message" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-mist hover:text-primary" onClick={onDismiss} type="button"><FiX /></button>
    </div>
  );
}
