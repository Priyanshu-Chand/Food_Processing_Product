import { motion } from 'framer-motion';
import { useState } from 'react';
import { FiEdit3, FiLayers, FiPlus, FiTrash2, FiType } from 'react-icons/fi';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import useAuth from '../hooks/useAuth';
import useApiResource from '../hooks/useApiResource';
import { apiRequest } from '../lib/api';

const emptyBrief = { title: '', mood: '', colors: '', typography: '', material: '', labelHierarchy: '', labelDetails: '' };
const toForm = (brief) => ({ ...brief, colors: brief.colors?.join(', ') ?? '', labelHierarchy: brief.labelHierarchy?.join(', ') ?? '', labelDetails: brief.labelDetails?.join('\n') ?? '' });
const toPayload = (form) => ({ ...form, colors: form.colors.split(',').map((item) => item.trim()).filter(Boolean), labelHierarchy: form.labelHierarchy.split(',').map((item) => item.trim()).filter(Boolean), labelDetails: form.labelDetails.split('\n').map((item) => item.trim()).filter(Boolean) });

function PackagingForm({ form, onChange, onSubmit, saving }) {
  const fields = [['title', 'Product line', 'text'], ['mood', 'Visual tone', 'text'], ['material', 'Material', 'text'], ['colors', 'Colours (comma-separated)', 'text'], ['typography', 'Typography guidance', 'textarea'], ['labelHierarchy', 'Label hierarchy (comma-separated)', 'textarea'], ['labelDetails', 'Label details (one per line)', 'textarea']];
  return <form className="space-y-4" onSubmit={onSubmit}><div className="grid gap-4 md:grid-cols-2">{fields.map(([key, label, type]) => <label key={key} className={type === 'textarea' || key === 'colors' ? 'md:col-span-2' : ''}><span className="mb-2 block text-sm font-semibold text-primary">{label}</span>{type === 'textarea' ? <textarea required className="min-h-28 w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm outline-none focus:border-primary/25" value={form[key]} onChange={(event) => onChange((current) => ({ ...current, [key]: event.target.value }))} /> : <input required className="w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm outline-none focus:border-primary/25" value={form[key]} onChange={(event) => onChange((current) => ({ ...current, [key]: event.target.value }))} />}</label>)}</div><div className="flex justify-end"><Button disabled={saving} type="submit" variant="accent">{saving ? 'Saving…' : 'Save brief'}</Button></div></form>;
}

export default function Packaging() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { data: packagingBriefs, setData, isLoading, error, refetch } = useApiResource('/packaging', [], { auth: true });
  const [modal, setModal] = useState({ open: false, id: null });
  const [form, setForm] = useState(emptyBrief);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const openCreate = () => { setForm(emptyBrief); setModal({ open: true, id: null }); };
  const openEdit = (brief) => { setForm(toForm(brief)); setModal({ open: true, id: brief.id }); };
  const save = async (event) => { event.preventDefault(); try { setSaving(true); setMessage(''); const response = await apiRequest(modal.id ? `/packaging/${modal.id}` : '/packaging', { auth: true, method: modal.id ? 'PUT' : 'POST', body: JSON.stringify(toPayload(form)) }); setData((current) => modal.id ? current.map((brief) => brief.id === modal.id ? response.data : brief) : [response.data, ...current]); setModal({ open: false, id: null }); } catch (requestError) { setMessage(requestError.message); } finally { setSaving(false); } };
  const remove = async (id) => { if (!window.confirm('Delete this packaging brief?')) return; try { await apiRequest(`/packaging/${id}`, { auth: true, method: 'DELETE' }); setData((current) => current.filter((brief) => brief.id !== id)); } catch (requestError) { setMessage(requestError.message); } };
  if (isLoading) return <Loader message="Loading packaging briefs from MongoDB." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  return <div className="space-y-6"><Toast message={message} onDismiss={() => setMessage('')} /><section className="glass-card bg-hero p-6 md:p-8"><div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="subtle-label">Packaging Research Module</p><h2 className="mt-2 font-display text-4xl text-primary">Design directions for premium organic retail.</h2><p className="mt-4 max-w-3xl text-sm leading-8 text-ink/72">Packaging briefs are stored in MongoDB and available to the operational team.</p></div>{isAdmin ? <Button onClick={openCreate} variant="accent"><FiPlus /> Add brief</Button> : null}</div></section><section className="grid gap-6 xl:grid-cols-2">{packagingBriefs.length === 0 ? <div className="glass-card p-10 text-center xl:col-span-2">No packaging briefs yet.</div> : packagingBriefs.map((brief, index) => <motion.article key={brief.id} className="glass-card overflow-hidden" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}><div className="flex items-start justify-between gap-4 border-b border-primary/8 bg-white/35 px-6 py-5"><div><p className="subtle-label">Product line</p><h3 className="mt-2 text-3xl font-semibold text-primary">{brief.title}</h3></div>{isAdmin ? <div className="flex gap-2"><Button className="px-3 py-2" onClick={() => openEdit(brief)} variant="ghost"><FiEdit3 /></Button><Button className="px-3 py-2" onClick={() => remove(brief.id)} variant="danger"><FiTrash2 /></Button></div> : null}</div><div className="space-y-5 p-6"><div className="grid gap-4 md:grid-cols-2"><div className="rounded-[24px] bg-mist p-4"><p className="text-xs uppercase tracking-[0.3em] text-primary/55">Visual tone</p><p className="mt-3 text-lg font-semibold text-primary">{brief.mood}</p></div><div className="rounded-[24px] bg-mist p-4"><p className="text-xs uppercase tracking-[0.3em] text-primary/55">Material</p><p className="mt-3 text-lg font-semibold text-primary">{brief.material}</p></div></div><div className="rounded-[24px] bg-white/60 p-5"><p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-primary"><FiLayers /> Colour palette</p><div className="mt-4 flex flex-wrap gap-3">{brief.colors.map((color) => <span key={color} className="rounded-full bg-background px-4 py-2 text-sm font-semibold text-primary">{color}</span>)}</div></div><div className="rounded-[24px] bg-white/60 p-5"><p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-primary"><FiType /> Typography</p><p className="mt-4 text-sm leading-7 text-ink/72">{brief.typography}</p></div><div className="rounded-[24px] bg-mist p-5"><p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">Label information</p><ul className="mt-4 space-y-2 text-sm leading-7 text-ink/72">{brief.labelDetails.map((detail) => <li key={detail}>• {detail}</li>)}</ul></div></div></motion.article>)}</section><Modal isOpen={modal.open} onClose={() => setModal({ open: false, id: null })} title={modal.id ? 'Edit packaging brief' : 'Add packaging brief'}><PackagingForm form={form} onChange={setForm} onSubmit={save} saving={saving} /></Modal></div>;
}
