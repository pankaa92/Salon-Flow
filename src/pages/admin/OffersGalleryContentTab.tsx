import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useSalon } from '../../context/SalonContext';
import {
  deleteGalleryItemAdmin,
  deleteOfferAdmin,
  deleteTestimonialAdmin,
  saveGalleryItemAdmin,
  saveOfferAdmin,
  saveSalonSettings,
  saveTestimonialAdmin,
} from '../../services/salonService';
import {
  GalleryItem,
  OfferItem,
  SalonSettings,
  TestimonialItem,
  WhyChooseUsItem,
} from '../../types/salon';
import { formatCurrency } from '../../utils/formatting';

const STUDIO_IMAGE_PRESETS = [
  { label: 'Editorial Hero', url: '/src/assets/images/editorial_hero_campaign_1796796437259.jpg' },
  { label: 'Brand Atelier', url: '/src/assets/images/editorial_brand_atelier_1796796437676.jpg' },
  { label: 'Sculptural Nails', url: '/src/assets/images/editorial_nails_sculptural_1796796437682.jpg' },
  { label: 'Director Portrait', url: '/src/assets/images/editorial_artist_portrait_1796796439263.jpg' },
  { label: 'Hair Atelier', url: '/src/assets/images/service_hair_atelier_1796794935879.jpg' },
  { label: 'Skin Ritual', url: '/src/assets/images/service_skin_ritual_1796794937374.jpg' },
  { label: 'Bridal Makeup', url: '/src/assets/images/service_bridal_makeup_1796794937191.jpg' },
  { label: 'Lead Stylist', url: '/src/assets/images/stylist_portrait_lead_1796794937783.jpg' },
  { label: 'Senior Colourist', url: '/src/assets/images/stylist_portrait_senior_1796794937295.jpg' },
];

const GALLERY_CATEGORIES = [
  'Salon Interior',
  'Hair Styling',
  'Makeup',
  'Bridal',
  'Skin Care',
  'Transformations',
];

export const OffersTab: React.FC = () => {
  const { offers, settings, refreshCatalog } = useSalon();
  const [editing, setEditing] = useState<Partial<OfferItem> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OfferItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing({
      id: '',
      title: '',
      description: '',
      imageUrl: STUDIO_IMAGE_PRESETS[0].url,
      discountType: 'percentage',
      discountValue: 15,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      terms: '',
      isActive: true,
      displayOrder: offers.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title?.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await saveOfferAdmin({
        id: editing.id || '',
        title: editing.title.trim(),
        description: editing.description?.trim() || '',
        imageUrl: editing.imageUrl?.trim() || '',
        discountType: editing.discountType || 'percentage',
        discountValue: Number(editing.discountValue) || 0,
        startDate: editing.startDate || '',
        endDate: editing.endDate || '',
        terms: editing.terms?.trim() || '',
        isActive: editing.isActive ?? true,
        displayOrder: Number(editing.displayOrder) || 1,
      });
      setEditing(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save offer.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      await deleteOfferAdmin(deleteTarget.id);
      setDeleteTarget(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete offer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Offers &amp; Packages
          </h2>
          <p className="text-xs text-[#96ABA2] mt-0.5">
            Publish seasonal packages, first-visit incentives, and bridal privileges.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Offer
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="admin-card rounded-sm overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-[#0A1612]">
              <SafeImage
                src={offer.imageUrl}
                alt={offer.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{offer.title}</h3>
                <span className={`text-[11px] font-medium shrink-0 ${offer.isActive ? 'text-[#6ED3A5]' : 'text-[#7C9289]'}`}>
                  {offer.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#D4B883] tabular-nums">
                {offer.discountType === 'percentage'
                  ? `${offer.discountValue}% Off`
                  : `${formatCurrency(offer.discountValue, settings.currency)} Savings`}
                {offer.endDate ? ` · Valid until ${offer.endDate}` : ''}
              </p>
              <p className="mt-2 text-xs text-[#D2DDD7] flex-1 leading-relaxed">
                {offer.description}
              </p>
              <div className="mt-4 pt-3 border-t border-[#D4B883]/15 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ ...offer })}
                  className="px-3 py-1.5 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(offer)}
                  className="px-3 py-1.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/55 hover:border-[#D4B883]/50 text-[#F6CFD7] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/25 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {editing.id ? 'Edit Offer' : 'Create Offer'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Offer Title *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Description</label>
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Discount Type</label>
                <select
                  value={editing.discountType || 'percentage'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      discountType: e.target.value as 'percentage' | 'fixed',
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount ({settings.currency})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Discount Value *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editing.discountValue ?? 0}
                  onChange={(e) =>
                    setEditing({ ...editing, discountValue: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Valid From</label>
                <input
                  type="date"
                  value={editing.startDate || ''}
                  onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Valid Until</label>
                <input
                  type="date"
                  value={editing.endDate || ''}
                  onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Image URL</label>
              <input
                type="text"
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setEditing({ ...editing, imageUrl: preset.url })}
                    className="px-2 py-1 text-[11px] rounded-xs bg-[#0A1612] border border-[#D4B883]/20 hover:border-[#D4B883] text-[#D2DDD7] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Terms &amp; Conditions</label>
              <textarea
                rows={2}
                value={editing.terms || ''}
                onChange={(e) => setEditing({ ...editing, terms: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>

            <div className="flex items-center justify-between text-[#E2ECE7]">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editing.isActive ?? true}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                Active on Website
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span>Order</span>
                <input
                  type="number"
                  min={1}
                  value={editing.displayOrder ?? 1}
                  onChange={(e) =>
                    setEditing({ ...editing, displayOrder: Number(e.target.value) })
                  }
                  className="w-16 px-2 py-1 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Offer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/25 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-white">Delete {deleteTarget.title}?</h3>
            <p className="text-xs text-[#96ABA2]">
              This offer will be removed from the public Offers &amp; Packages page.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="px-4 py-2 rounded-sm bg-[#6B2737] hover:bg-[#823244] border border-[#9E475B]/60 text-white text-xs font-medium cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const GalleryTab: React.FC = () => {
  const { gallery, refreshCatalog } = useSalon();
  const [editing, setEditing] = useState<Partial<GalleryItem> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      imageUrl: STUDIO_IMAGE_PRESETS[0].url,
      caption: '',
      category: GALLERY_CATEGORIES[0],
      displayOrder: gallery.length + 1,
      isActive: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.imageUrl?.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await saveGalleryItemAdmin(
        {
          id: editing.id || '',
          imageUrl: editing.imageUrl.trim(),
          caption: editing.caption?.trim() || '',
          category: editing.category || GALLERY_CATEGORIES[0],
          displayOrder: Number(editing.displayOrder) || 1,
          isActive: editing.isActive ?? true,
        },
        isNew
      );
      setEditing(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery item.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await deleteGalleryItemAdmin(id);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete photo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">Gallery Curation</h2>
          <p className="text-xs text-[#96ABA2] mt-0.5">
            Add, reorder, or hide studio photography. Only publish photographs with client or studio permission.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Photo
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {gallery.map((item) => (
          <div
            key={item.id}
            className="admin-card rounded-sm overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-[#0A1612]">
              <SafeImage
                src={item.imageUrl}
                alt={item.caption || item.category}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] text-[#96ABA2]">
                  <span className="uppercase tracking-wider text-[#D4B883] font-semibold">
                    {item.category}
                  </span>
                  <span className="tabular-nums">
                    #{item.displayOrder} · {item.isActive ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-white">
                  {item.caption || 'No caption added'}
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D4B883]/15">
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setEditing({ ...item });
                  }}
                  className="px-3 py-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white text-xs cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(item.id)}
                  className="px-3 py-1 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/55 hover:border-[#D4B883]/50 text-[#F6CFD7] text-xs cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/25 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isNew ? 'Add Gallery Photo' : 'Edit Gallery Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Image URL *</label>
              <input
                type="text"
                required
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setEditing({ ...editing, imageUrl: preset.url })}
                    className="px-2 py-1 text-[11px] rounded-xs bg-[#0A1612] border border-[#D4B883]/20 hover:border-[#D4B883] text-[#D2DDD7] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Category *</label>
                <select
                  value={editing.category || GALLERY_CATEGORIES[0]}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Display Order</label>
                <input
                  type="number"
                  min={1}
                  value={editing.displayOrder ?? 1}
                  onChange={(e) =>
                    setEditing({ ...editing, displayOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Caption</label>
              <input
                type="text"
                value={editing.caption || ''}
                onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#E2ECE7]">
              <input
                type="checkbox"
                checked={editing.isActive ?? true}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Visible in Public Gallery
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Photo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const WebsiteContentTab: React.FC = () => {
  const { settings, testimonials, refreshCatalog } = useSalon();
  const [draft, setDraft] = useState<SalonSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingTes, setEditingTes] = useState<Partial<TestimonialItem> | null>(null);
  const [isNewTes, setIsNewTes] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await saveSalonSettings(draft);
      await refreshCatalog(true);
      setSavedMsg('Website copy, hero imagery, and contact details updated live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save website content.');
    } finally {
      setSaving(false);
    }
  };

  const updateWhyChooseUs = (idx: number, field: keyof WhyChooseUsItem, value: string) => {
    const next = [...(draft.whyChooseUs || [])];
    next[idx] = { ...next[idx], [field]: value };
    setDraft({ ...draft, whyChooseUs: next });
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTes || !editingTes.customerName?.trim() || !editingTes.review?.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await saveTestimonialAdmin(
        {
          id: editingTes.id || '',
          customerName: editingTes.customerName.trim(),
          serviceUsed: editingTes.serviceUsed?.trim() || '',
          review: editingTes.review.trim(),
          rating: Number(editingTes.rating) || 5,
          isActive: editingTes.isActive ?? true,
          displayOrder: Number(editingTes.displayOrder) || 1,
        },
        isNewTes
      );
      setEditingTes(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save testimonial.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">
          Website Content &amp; Testimonials
        </h2>
        <p className="text-xs text-[#96ABA2] mt-0.5">
          Customize homepage headlines, studio story, contact coordinates, social links, and guest reviews.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="p-3.5 rounded-sm bg-[#0E5A43]/30 border border-[#2B8A68] text-xs text-[#AEEFD1]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSaveContent} className="space-y-6">
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Brand, Hero &amp; About Section
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Salon Name *</label>
              <input
                type="text"
                required
                value={draft.salonName}
                onChange={(e) => setDraft({ ...draft, salonName: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Hero Headline *</label>
              <input
                type="text"
                required
                value={draft.heroHeadline}
                onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Hero Image URL</label>
              <input
                type="text"
                value={draft.heroImageUrl}
                onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">
                Custom Logo URL <span className="text-[#7C9289] font-normal">(optional — leave blank for the bespoke SalonFlow crest)</span>
              </label>
              <input
                type="text"
                value={draft.logoUrl || ''}
                placeholder="Leave blank to use default signature crest"
                onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Hero Supporting Text</label>
            <textarea
              rows={2}
              value={draft.heroDescription}
              onChange={(e) => setDraft({ ...draft, heroDescription: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">About Section Headline</label>
              <input
                type="text"
                value={draft.aboutTitle}
                onChange={(e) => setDraft({ ...draft, aboutTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Footer Tag Note</label>
              <input
                type="text"
                value={draft.footerNote}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D2DDD7] mb-1">About Description</label>
            <textarea
              rows={3}
              value={draft.aboutDescription}
              onChange={(e) => setDraft({ ...draft, aboutDescription: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
            />
          </div>
        </div>

        {/* Why Choose Us */}
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            The Experience Pillars
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(draft.whyChooseUs || []).map((item, idx) => (
              <div key={idx} className="p-4 rounded-sm bg-[#0A1612] border border-[#D4B883]/15 space-y-2">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateWhyChooseUs(idx, 'title', e.target.value)}
                  placeholder="Pillar title"
                  className="w-full px-3 py-1.5 text-xs font-medium rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-white"
                />
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) => updateWhyChooseUs(idx, 'description', e.target.value)}
                  placeholder="Supporting explanation"
                  className="w-full px-3 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#D2DDD7]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Contact, Social & Map Coordinates */}
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Contact, Address &amp; Map Coordinates
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Phone</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={draft.whatsapp}
                onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Concierge Email</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Street Address</label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">City</label>
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">State</label>
              <input
                type="text"
                value={draft.state}
                onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Postal Code</label>
              <input
                type="text"
                value={draft.postalCode}
                onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={draft.latitude}
                  onChange={(e) => setDraft({ ...draft, latitude: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={draft.longitude}
                  onChange={(e) => setDraft({ ...draft, longitude: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Instagram URL</label>
              <input
                type="url"
                value={draft.instagramUrl}
                onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Facebook URL</label>
              <input
                type="url"
                value={draft.facebookUrl}
                onChange={(e) => setDraft({ ...draft, facebookUrl: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-sm admin-btn-primary text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving Content...' : 'Save Website Content'}
            </button>
          </div>
        </div>
      </form>

      {/* Testimonials CRUD */}
      <div className="admin-card rounded-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Client Testimonials
          </h3>
          <button
            type="button"
            onClick={() => {
              setIsNewTes(true);
              setEditingTes({
                id: '',
                customerName: '',
                serviceUsed: '',
                review: '',
                rating: 5,
                isActive: true,
                displayOrder: testimonials.length + 1,
              });
            }}
            className="px-3.5 py-2 rounded-sm admin-btn-primary text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Review
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {testimonials.map((t) => (
            <div key={t.id} className="p-4 rounded-sm bg-[#0A1612] border border-[#D4B883]/15 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-0.5 text-[#D4B883]">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span className={`text-[11px] font-medium ${t.isActive ? 'text-[#6ED3A5]' : 'text-[#7C9289]'}`}>
                  {t.isActive ? 'Visible' : 'Hidden'}
                </span>
              </div>
              <p className="text-xs text-[#D2DDD7] italic">&ldquo;{t.review}&rdquo;</p>
              <p className="text-xs font-medium text-white">
                {t.customerName} <span className="text-[#96ABA2] font-normal">· {t.serviceUsed}</span>
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewTes(false);
                    setEditingTes({ ...t });
                  }}
                  className="text-xs text-[#D4B883] hover:underline cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTestimonialAdmin(t.id);
                    await refreshCatalog(true);
                  }}
                  className="text-xs text-[#E598A8] hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingTes && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTestimonial}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/25 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isNewTes ? 'Add Testimonial' : 'Edit Testimonial'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTes(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Customer Name *</label>
              <input
                type="text"
                required
                value={editingTes.customerName || ''}
                onChange={(e) => setEditingTes({ ...editingTes, customerName: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Service Used</label>
                <input
                  type="text"
                  value={editingTes.serviceUsed || ''}
                  onChange={(e) => setEditingTes({ ...editingTes, serviceUsed: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Rating (1–5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={editingTes.rating ?? 5}
                  onChange={(e) =>
                    setEditingTes({ ...editingTes, rating: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Review Quote *</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={editingTes.review || ''}
                onChange={(e) => setEditingTes({ ...editingTes, review: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#E2ECE7]">
              <input
                type="checkbox"
                checked={editingTes.isActive ?? true}
                onChange={(e) => setEditingTes({ ...editingTes, isActive: e.target.checked })}
              />
              Visible on Homepage
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTes(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
