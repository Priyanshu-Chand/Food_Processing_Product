export default function Toast({ message, onDismiss, variant = 'error' }) {
  if (!message) return null;
  const styles = variant === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-red-200 bg-red-50 text-red-800';
  return (
    <div aria-live="polite" className={`fixed right-5 top-5 z-[60] max-w-sm rounded-2xl border px-5 py-4 text-sm font-semibold shadow-xl ${styles}`} role="alert">
      {message}
      <button className="ml-4 underline" onClick={onDismiss} type="button">Dismiss</button>
    </div>
  );
}
