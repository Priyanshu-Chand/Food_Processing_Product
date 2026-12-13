import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';

export default function Modal({ children, isOpen, title, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1d2b20]/45 p-4 backdrop-blur-sm md:items-center md:p-6"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-modal="true"
            className="glass-card my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden p-5 md:p-6"
            role="dialog"
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
            transition={{ duration: 0.2 }}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="subtle-label">Entry Manager</p>
                <h3 className="mt-2 text-2xl font-semibold text-primary">{title}</h3>
              </div>
              <button
                className="rounded-full bg-mist px-3 py-2 text-sm font-semibold text-primary"
                onClick={onClose}
                type="button"
              >
                Close
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
              {children}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
