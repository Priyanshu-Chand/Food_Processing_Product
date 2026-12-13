import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { FiBox, FiDollarSign, FiEdit3, FiPlus, FiSearch, FiTag, FiTrash2 } from 'react-icons/fi';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import useApiResource from '../hooks/useApiResource';
import { apiRequest } from '../lib/api';

const productTemplate = {
  name: '',
  shortLabel: '',
  category: '',
  origin: '',
  weight: '',
  priceValue: 0,
  tagline: '',
  highlights: '',
  tone: 'Premium',
  imageGradient: 'from-[#2D6A4F] via-[#7EA172] to-[#E2B870]',
  imageUrl: '',
  imageAlt: '',
  imageSearchQuery: '',
  imageAttribution: {},
  description: '',
};

const productFields = [
  ['name', 'Product Name', 'text'],
  ['shortLabel', 'Short Label', 'text'],
  ['category', 'Category', 'text'],
  ['origin', 'Origin', 'text'],
  ['weight', 'Weight', 'text'],
  ['priceValue', 'Price Value', 'number'],
  ['tagline', 'Tagline', 'text'],
  ['highlights', 'Highlights', 'text'],
  ['tone', 'Tone', 'text'],
  ['imageGradient', 'Image Gradient', 'text'],
  ['imageUrl', 'Approved product image URL (optional)', 'url', false],
  ['imageSearchQuery', 'Image search phrase (optional)', 'text', false],
  ['description', 'Description', 'textarea'],
];

const toFormState = (product) => ({
  name: product.name ?? '',
  shortLabel: product.shortLabel ?? '',
  category: product.category ?? '',
  origin: product.origin ?? '',
  weight: product.weight ?? '',
  priceValue: product.priceValue ?? 0,
  tagline: product.tagline ?? '',
  highlights: Array.isArray(product.highlights) ? product.highlights.join(', ') : '',
  tone: product.tone ?? 'Premium',
  imageGradient: product.imageGradient ?? productTemplate.imageGradient,
  imageUrl: product.imageUrl ?? '',
  imageAlt: product.imageAlt ?? '',
  imageSearchQuery: product.imageSearchQuery ?? '',
  imageAttribution: product.imageAttribution ?? {},
  description: product.description ?? '',
});

const toPayload = (formState) => ({
  ...formState,
  priceValue: Number(formState.priceValue),
  highlights: formState.highlights
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
});

function ProductForm({ formState, isFindingImage, isSaving, onFindImage, onSubmit, setFormState }) {
  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        {productFields.map(([key, label, type, required = true]) => (
          <label
            className={key === 'tagline' || key === 'imageGradient' || key === 'description' ? 'md:col-span-2' : ''}
            key={key}
          >
            <span className="mb-2 block text-sm font-semibold text-primary">{label}</span>
            {type === 'textarea' ? (
              <textarea
                className="min-h-28 w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
                required={required}
                value={formState[key]}
              />
            ) : (
              <input
                className="w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    [key]: type === 'number' ? Number(event.target.value) : event.target.value,
                  }))
                }
                required={required}
                type={type}
                value={formState[key]}
              />
            )}
          </label>
        ))}
      </div>
      <div className="rounded-2xl border border-primary/10 bg-mist p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">Safe product photo</p>
            <p className="mt-1 text-xs leading-5 text-ink/65">Finds one landscape food image with a high content-safety filter. You may also paste an approved HTTPS image URL above.</p>
          </div>
          <Button disabled={isFindingImage || !formState.name.trim() || !formState.category.trim()} onClick={onFindImage} type="button" variant="secondary">{isFindingImage ? 'Finding photo...' : 'Find safe photo'}</Button>
        </div>
        {formState.imageUrl ? <div className="mt-4 flex items-center gap-3"><img alt={formState.imageAlt || 'Product preview'} className="h-16 w-24 rounded-xl object-cover" src={formState.imageUrl} /><p className="text-xs text-ink/65">{formState.imageAttribution?.photographer ? `Photo by ${formState.imageAttribution.photographer}` : 'Owner-approved product photo'}</p></div> : null}
      </div>
      <p className="text-xs leading-6 text-ink/60">Enter highlights as comma-separated values.</p>
      <div className="flex justify-end">
        <Button disabled={isSaving} type="submit" variant="accent">
          {isSaving ? 'Saving...' : 'Save Product'}
        </Button>
      </div>
    </form>
  );
}

export default function AdminProducts() {
  const { data: products, setData: setProducts, isLoading, error, refetch } = useApiResource('/products', [], { auth: true });
  const [searchTerm, setSearchTerm] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isFindingImage, setIsFindingImage] = useState(false);
  const [isBackfillingImages, setIsBackfillingImages] = useState(false);
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'create',
    editingId: null,
  });
  const [formState, setFormState] = useState(productTemplate);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) {
      return products;
    }

    return products.filter((product) =>
      [
        product.name,
        product.shortLabel,
        product.category,
        product.origin,
        product.weight,
        product.tone,
        product.tagline,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [products, searchTerm]);

  const averagePrice = products.length
    ? `Rs ${Math.round(products.reduce((sum, product) => sum + product.priceValue, 0) / products.length)}`
    : 'Rs 0';
  const totalCategories = new Set(products.map((product) => product.category)).size;

  const openCreateModal = () => {
    setMutationError('');
    setFormState(productTemplate);
    setModalState({ isOpen: true, mode: 'create', editingId: null });
  };

  const openEditModal = (product) => {
    setMutationError('');
    setFormState(toFormState(product));
    setModalState({ isOpen: true, mode: 'edit', editingId: product.id });
  };

  const closeModal = () => {
    setModalState((current) => ({ ...current, isOpen: false }));
  };

  const saveProduct = async (event) => {
    event.preventDefault();

    try {
      setIsSaving(true);
      setMutationError('');

      if (modalState.mode === 'edit') {
        const response = await apiRequest(`/products/${modalState.editingId}`, {
          auth: true,
          method: 'PUT',
          body: JSON.stringify(toPayload(formState)),
        });
        setProducts((current) =>
          current.map((product) => (product.id === modalState.editingId ? response.data : product)),
        );
      } else {
        const response = await apiRequest('/products', {
          auth: true,
          method: 'POST',
          body: JSON.stringify(toPayload(formState)),
        });
        setProducts((current) => [response.data, ...current]);
      }

      closeModal();
    } catch (requestError) {
      setMutationError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const findImage = async () => {
    try {
      setIsFindingImage(true);
      setMutationError('');
      const response = await apiRequest('/products/suggest-image', {
        auth: true,
        method: 'POST',
        body: JSON.stringify({ name: formState.name, category: formState.category, imageSearchQuery: formState.imageSearchQuery }),
      });
      setFormState((current) => ({ ...current, ...response.data }));
    } catch (requestError) {
      setMutationError(requestError.message);
    } finally {
      setIsFindingImage(false);
    }
  };

  const populateMissingImages = async () => {
    try {
      setIsBackfillingImages(true);
      setMutationError('');
      const response = await apiRequest('/products/backfill-images', { auth: true, method: 'POST' });
      await refetch();
      if (response.data.failures?.length) {
        setMutationError(`Added ${response.data.updatedCount} photos. No approved result was found for: ${response.data.failures.join(', ')}.`);
      }
    } catch (requestError) {
      setMutationError(requestError.message);
    } finally {
      setIsBackfillingImages(false);
    }
  };

  const deleteProduct = async (productId) => {
    if (!window.confirm('Delete this product?')) {
      return;
    }

    try {
      setMutationError('');
      await apiRequest(`/products/${productId}`, {
        auth: true,
        method: 'DELETE',
        headers: {},
      });
      setProducts((current) => current.filter((product) => product.id !== productId));
    } catch (requestError) {
      setMutationError(requestError.message);
    }
  };

  if (isLoading) {
    return <Loader message="Loading the admin product catalog from the backend." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <Toast message={mutationError} onDismiss={() => setMutationError('')} />
      {mutationError ? (
        <div className="rounded-[24px] border border-red-200 bg-red-50/80 px-5 py-4 text-sm text-red-700">
          {mutationError}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Listed Products', value: products.length, note: 'Customer-facing catalog items', icon: FiBox },
          { label: 'Avg Selling Price', value: averagePrice, note: 'Across current D2C assortment', icon: FiDollarSign },
          { label: 'Core Categories', value: String(totalCategories), note: 'Live categories from the active catalog', icon: FiTag },
        ].map(({ label, value, note, icon: Icon }, index) => (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5"
            initial={{ opacity: 0, y: 16 }}
            key={label}
            transition={{ delay: index * 0.08, duration: 0.35 }}
          >
            <Icon className="text-2xl text-accent" />
            <p className="mt-4 text-sm uppercase tracking-[0.28em] text-primary/55">{label}</p>
            <p className="mt-3 font-display text-4xl text-primary">{value}</p>
            <p className="mt-3 text-sm leading-6 text-ink/65">{note}</p>
          </motion.div>
        ))}
      </section>

      <section className="glass-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-primary/8 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="subtle-label">Admin Products</p>
            <h2 className="mt-2 text-2xl font-semibold text-primary">Product catalog management view</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={openCreateModal} variant="accent">
              <FiPlus />
              Add Product
            </Button>
            <Button disabled={isBackfillingImages} onClick={populateMissingImages} variant="secondary">{isBackfillingImages ? 'Finding photos...' : 'Add safe photos'}</Button>
            <Button onClick={refetch} variant="secondary">Refresh Catalog</Button>
          </div>
        </div>

        <div className="border-b border-primary/8 px-6 py-4">
          <label className="flex max-w-xl items-center gap-3 rounded-[22px] border border-primary/10 bg-mist px-4 py-3">
            <FiSearch className="text-primary" />
            <input
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink/45"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search name, category, origin, tone..."
              type="text"
              value={searchTerm}
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/55 text-primary/70">
              <tr>
                {['Product', 'Category', 'Weight', 'Price', 'Tone', 'Status', 'Actions'].map((heading) => (
                  <th className="px-6 py-4 font-semibold" key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? <tr><td className="px-6 py-10 text-center text-sm text-ink/65" colSpan="7">No products yet. Add your first product.</td></tr> : filteredProducts.map((product) => (
                <tr className="border-t border-primary/8" key={product.id}>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-primary">{product.name}</p>
                    <p className="mt-1 text-xs text-ink/55">{product.origin}</p>
                  </td>
                  <td className="px-6 py-4">{product.category}</td>
                  <td className="px-6 py-4">{product.weight}</td>
                  <td className="px-6 py-4">{product.price}</td>
                  <td className="px-6 py-4">{product.tone}</td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                      Live API
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <Button className="px-3 py-2" onClick={() => openEditModal(product)} variant="ghost">
                        <FiEdit3 />
                      </Button>
                      <Button className="px-3 py-2" onClick={() => deleteProduct(product.id)} variant="danger">
                        <FiTrash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        title={modalState.mode === 'edit' ? 'Edit product' : 'Add product'}
      >
        <ProductForm
          formState={formState}
          isFindingImage={isFindingImage}
          isSaving={isSaving}
          onFindImage={findImage}
          onSubmit={saveProduct}
          setFormState={setFormState}
        />
      </Modal>
    </div>
  );
}
