import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  deleteServiceAdmin,
  saveCategoryAdmin,
  saveServiceAdmin,
} from '../../services/salonService';
import { ServiceItem } from '../../types/salon';
import { formatCurrency } from '../../utils/formatting';

export const ServicesTab: React.FC = () => {
  const { categories, services, settings, refreshCatalog } = useSalon();
  const [editing, setEditing] = useState<Partial<ServiceItem> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [showCatForm, setShowCatForm] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNewService = () => {
    setIsNew(true);
    setEditing({
      id: '',
      categoryId: categories[0]?.id || 'cat_hair',
      categoryName: categories[0]?.name || 'Hair',
      name: '',
      description: '',
      price: 1500,
      discountedPrice: null,
      durationMinutes: 60,
      imageUrl: '',
      isActive: true,
      popular: false,
      displayOrder: services.length + 1,
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name?.trim()) return;
    const cat = categories.find((c) => c.id === editing.categoryId);
    setBusy(true);
    setError(null);
    try {
      await saveServiceAdmin(
        {
          id: editing.id || '',
          categoryId: editing.categoryId || 'cat_hair',
          categoryName: cat?.name || editing.categoryName || 'Hair',
          name: editing.name.trim(),
          description: editing.description?.trim() || '',
          price: Number(editing.price) || 0,
          discountedPrice:
            editing.discountedPrice && Number(editing.discountedPrice) > 0
              ? Number(editing.discountedPrice)
              : null,
          durationMinutes: Number(editing.durationMinutes) || 30,
          imageUrl: editing.imageUrl?.trim() || '',
          isActive: editing.isActive ?? true,
          popular: editing.popular ?? false,
          displayOrder: Number(editing.displayOrder) || 1,
        },
        isNew
      );
      setEditing(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await saveCategoryAdmin({
        id: '',
        name: newCatName.trim(),
        description: newCatDesc.trim(),
        imageUrl: '',
        displayOrder: categories.length + 1,
        isActive: true,
      });
      setNewCatName('');
      setNewCatDesc('');
      setShowCatForm(false);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteServiceAdmin(deleteTarget.id);
      setDeleteTarget(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete service.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Services &amp; Categories
          </h2>
          <p className="text-xs text-[#96ABA2] mt-0.5">
            Pricing, durations, discounts, and active visibility update the public site live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCatForm((v) => !v)}
            className="px-3.5 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] hover:border-[#D4B883] text-xs font-medium text-[#E2ECE7] hover:text-white cursor-pointer whitespace-nowrap"
          >
            + Category
          </button>
          <button
            type="button"
            onClick={openNewService}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Service
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {error}
        </div>
      )}

      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="admin-card rounded-sm p-5 flex flex-col sm:flex-row gap-3 items-end"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Category Name *</label>
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="e.g., Scalp Therapy"
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
            />
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Description</label>
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Save Category
          </button>
        </form>
      )}

      <div className="admin-card rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#132620] text-[#D4B883] border-b border-[#D4B883]/18">
              <tr>
                <th className="py-3.5 px-4 font-medium">Order</th>
                <th className="py-3.5 px-4 font-medium">Service</th>
                <th className="py-3.5 px-4 font-medium">Category</th>
                <th className="py-3.5 px-4 font-medium">Duration</th>
                <th className="py-3.5 px-4 font-medium text-right">Price</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4B883]/12">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-[#142822]/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#96ABA2]">{srv.displayOrder}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-white">{srv.name}</p>
                    {srv.popular && <span className="text-[11px] font-medium text-[#D4B883]">Popular</span>}
                  </td>
                  <td className="py-3.5 px-4 text-[#D2DDD7]">{srv.categoryName}</td>
                  <td className="py-3.5 px-4 tabular-nums text-[#D2DDD7]">{srv.durationMinutes} min</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                    {srv.discountedPrice ? (
                      <>
                        <span>{formatCurrency(srv.discountedPrice, settings.currency)}</span>{' '}
                        <span className="text-[#7C9289] line-through">
                          {formatCurrency(srv.price, settings.currency)}
                        </span>
                      </>
                    ) : (
                      formatCurrency(srv.price, settings.currency)
                    )}
                  </td>
                  <td className={`py-3.5 px-4 font-medium ${srv.isActive ? 'text-[#6ED3A5]' : 'text-[#7C9289]'}`}>
                    {srv.isActive ? 'Active' : 'Inactive'}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing({ ...srv });
                      }}
                      className="p-1.5 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white cursor-pointer"
                      aria-label={`Edit ${srv.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(srv)}
                      className="p-1.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/55 hover:border-[#D4B883]/60 text-[#F6CFD7] cursor-pointer"
                      aria-label={`Delete ${srv.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit / Create Service Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveService}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isNew ? 'Add Service' : 'Edit Service'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Category *</label>
                <select
                  value={editing.categoryId || ''}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Description</label>
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Price ({settings.currency}) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editing.price ?? 0}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Discounted ({settings.currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editing.discountedPrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      discountedPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Duration (min) *</label>
                <input
                  type="number"
                  min={5}
                  step={5}
                  required
                  value={editing.durationMinutes ?? 60}
                  onChange={(e) =>
                    setEditing({ ...editing, durationMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Image URL</label>
                <input
                  type="text"
                  value={editing.imageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  placeholder="/src/assets/images/..."
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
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

            <div className="flex items-center gap-6 text-xs text-[#E2ECE7]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.isActive ?? true}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                Active on Website
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.popular ?? false}
                  onChange={(e) => setEditing({ ...editing, popular: e.target.checked })}
                />
                Feature as Popular
              </label>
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
                {busy ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-white">Delete {deleteTarget.name}?</h3>
            <p className="text-xs text-[#96ABA2]">
              Historical appointments preserve a snapshot of this service, but it will be removed from the live catalogue.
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
