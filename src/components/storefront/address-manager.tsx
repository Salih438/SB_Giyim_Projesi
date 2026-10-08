'use client';

import { useState, useTransition } from 'react';
import type { AddressEntity } from '@/lib/repositories/interfaces/types';
import {
  createAddressAction,
  updateAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
} from '@/lib/actions/storefront.address.actions';

interface AddressManagerProps {
  addresses: AddressEntity[];
}

export function AddressManager({ addresses }: AddressManagerProps) {
  const [isPending, startTransition] = useTransition();
  const [editingAddress, setEditingAddress] = useState<AddressEntity | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const resetForm = () => {
    setTitle('');
    setFullName('');
    setPhone('');
    setCity('');
    setDistrict('');
    setFullAddress('');
    setPostalCode('');
    setIsDefault(false);
    setEditingAddress(null);
    setIsCreating(false);
    setError(null);
  };

  const handleStartEdit = (addr: AddressEntity) => {
    setEditingAddress(addr);
    setTitle(addr.title);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setCity(addr.city);
    setDistrict(addr.district);
    setFullAddress(addr.fullAddress);
    setPostalCode(addr.postalCode || '');
    setIsDefault(addr.isDefault);
    setIsCreating(false);
  };

  const handleStartCreate = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      if (editingAddress) {
        const res = await updateAddressAction({
          id: editingAddress.id,
          title,
          fullName,
          phone,
          city,
          district,
          fullAddress,
          postalCode: postalCode || null,
          isDefault,
        });

        if (!res.success) {
          setError(res.error ?? 'Adres güncellenemedi');
          return;
        }
      } else {
        const res = await createAddressAction({
          title,
          fullName,
          phone,
          city,
          district,
          fullAddress,
          postalCode: postalCode || null,
          isDefault,
        });

        if (!res.success) {
          setError(res.error ?? 'Adres eklenemedi');
          return;
        }
      }

      resetForm();
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Bu adresi silmek istediğinizden emin misiniz?')) return;

    startTransition(async () => {
      const res = await deleteAddressAction(id);
      if (!res.success) {
        alert(res.error ?? 'Adres silinemedi');
      }
    });
  };

  const handleSetDefault = (id: string) => {
    startTransition(async () => {
      const res = await setDefaultAddressAction(id);
      if (!res.success) {
        alert(res.error ?? 'Varsayılan adres güncellenemedi');
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Action Bar */}
      <div className="flex justify-between items-center">
        <p className="text-xs text-neutral-500">
          Kayıtlı teslimat ve fatura adreslerinizi yönetin.
        </p>
        {!isCreating && !editingAddress && (
          <button
            onClick={handleStartCreate}
            className="px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors shadow-xs"
          >
            + Yeni Adres Ekle
          </button>
        )}
      </div>

      {/* Address Form (Modal / Inline Drawer) */}
      {(isCreating || editingAddress) && (
        <form
          onSubmit={handleSubmit}
          className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs animate-in fade-in duration-200"
        >
          <div className="flex justify-between items-center border-b border-stone-brand pb-4">
            <h3 className="font-serif text-lg font-bold text-neutral-900">
              {editingAddress ? 'Adresi Düzenle' : 'Yeni Adres Ekle'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-neutral-400 hover:text-neutral-600"
            >
              ✕ Kapat
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Adres Başlığı *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Evim, Ofis"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Ad ve Soyad *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Teslim alacak kişi"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Telefon Numarası *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Şehir *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="İstanbul, Ankara..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                İlçe *
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Kadıköy, Beşiktaş..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Posta Kodu
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="34710"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-1">
                Açık Adres (Cadde, Mahalle, Bina No, Daire) *
              </label>
              <textarea
                rows={3}
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Açık adresinizi detaylı olarak yazınız..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isDefaultCheck"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded text-neutral-900 border-stone-brand focus:ring-0"
              />
              <label htmlFor="isDefaultCheck" className="text-xs text-neutral-700 font-medium cursor-pointer">
                Bu adresi varsayılan teslimat adresi olarak ayarla
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-brand">
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 bg-white hover:bg-sand text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-stone-brand"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 shadow-xs"
            >
              {isPending ? 'Kaydediliyor...' : 'Adresi Kaydet'}
            </button>
          </div>
        </form>
      )}

      {/* Address Cards Grid */}
      {addresses.length === 0 ? (
        <div className="bg-cream border border-stone-brand rounded-3xl p-12 text-center space-y-3">
          <span className="text-4xl opacity-40">📍</span>
          <h4 className="font-serif text-lg font-bold text-neutral-900">Henüz Kayıtlı Adresiniz Yok</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Siparişlerinizi daha hızlı tamamlamak için teslimat adresinizi hemen ekleyin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`bg-white border rounded-2xl p-6 space-y-4 transition-all relative ${
                addr.isDefault ? 'border-neutral-900 ring-1 ring-neutral-900 shadow-sm' : 'border-stone-brand hover:border-neutral-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs uppercase tracking-wider text-neutral-900">
                    {addr.title}
                  </span>
                  {addr.isDefault && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-neutral-900 text-white">
                      Varsayılan
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    onClick={() => handleStartEdit(addr)}
                    className="text-neutral-600 hover:text-neutral-900 font-semibold"
                  >
                    Düzenle
                  </button>
                  <span className="text-neutral-300">|</span>
                  <button
                    onClick={() => handleDelete(addr.id)}
                    className="text-red-500 hover:text-red-700 font-semibold"
                  >
                    Sil
                  </button>
                </div>
              </div>

              <div className="text-xs text-neutral-600 space-y-1">
                <div className="font-bold text-neutral-900">{addr.fullName}</div>
                <div>{addr.phone}</div>
                <div className="text-neutral-700 mt-2">{addr.fullAddress}</div>
                <div className="text-neutral-500">
                  {addr.district} / {addr.city} {addr.postalCode ? `(${addr.postalCode})` : ''}
                </div>
              </div>

              {!addr.isDefault && (
                <div className="pt-3 border-t border-stone-brand">
                  <button
                    onClick={() => handleSetDefault(addr.id)}
                    disabled={isPending}
                    className="text-[11px] font-bold text-neutral-700 hover:text-neutral-950 uppercase tracking-wider transition-colors"
                  >
                    Varsayılan Yap
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
