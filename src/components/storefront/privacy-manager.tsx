'use client';

import { useState, useTransition } from 'react';
import { exportUserDataAction, requestAccountDeletionAction } from '@/lib/actions/storefront.privacy.actions';
import { useRouter } from 'next/navigation';

export function PrivacyManager() {
  const router = useRouter();
  const [isExporting, startExportTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExportData = () => {
    setError(null);
    setMessage(null);

    startExportTransition(async () => {
      const res = await exportUserDataAction();
      if (!res.success || !res.data) {
        setError(res.error ?? 'Veriler indirilemedi');
        return;
      }

      // Trigger browser download of JSON
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(res.data, null, 2),
      )}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `sb_giyim_user_data_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setMessage('Verileriniz JSON formatında başarıyla indirildi.');
    });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmText !== 'HESABIMI SİL') {
      setError('Lütfen onaylamak için tam olarak "HESABIMI SİL" yazınız.');
      return;
    }

    startDeleteTransition(async () => {
      const res = await requestAccountDeletionAction();
      if (!res.success) {
        setError(res.error ?? 'Hesap silinemedi');
        return;
      }

      alert(res.message ?? 'Hesabınız başarıyla silindi.');
      router.push('/');
    });
  };

  return (
    <div className="space-y-8">
      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
          ✓ {message}
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs font-semibold">
          ✕ {error}
        </div>
      )}

      {/* KVKK / GDPR Data Export Card */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              KVKK Madde 11 Kapsamında
            </span>
            <h3 className="font-serif text-lg font-bold text-neutral-950">
              Kişisel Verilerimi İndir
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed max-w-xl">
              SB Giyim üzerinde saklanan tüm profil bilgilerinizi, sipariş geçmişinizi, adreslerinizi ve ürün yorumlarınızı içeren şifrelenmiş JSON veri dosyasını tek tıkla cihazınıza indirebilirsiniz.
            </p>
          </div>

          <button
            onClick={handleExportData}
            disabled={isExporting}
            className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs shrink-0 disabled:opacity-50"
          >
            {isExporting ? 'Hazırlanıyor...' : '📥 Verileri İndir (JSON)'}
          </button>
        </div>
      </div>

      {/* Account Deletion & Right to be Forgotten Card */}
      <div className="bg-red-50/30 border border-red-200/60 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-red-600 block">
              Unutulma Hakkı (Right to be Forgotten)
            </span>
            <h3 className="font-serif text-lg font-bold text-red-950">
              Hesabımı ve Verilerimi Kalıcı Olarak Sil
            </h3>
            <p className="text-xs text-red-800/80 leading-relaxed max-w-xl">
              Hesabınızı sildiğinizde kayıtlı teslimat adresleriniz, sepetiniz ve oturumunuz anında kaldırılır. Yasal vergi mevzuatı uyarınca geçmiş faturalarınız saklanmaya devam eder.
            </p>
          </div>

          <button
            onClick={() => setShowDeleteModal(true)}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs shrink-0"
          >
            Hesabı Sil
          </button>
        </div>
      </div>

      {/* Deletion Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border border-stone-brand rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl text-neutral-900">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-red-600">
                Hesabınızı Silmek İstediğinizden Emin Misiniz?
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Bu işlem geri alınamaz. Onaylamak için lütfen aşağıdaki alana büyük harflerle <strong>HESABIMI SİL</strong> yazınız.
              </p>
            </div>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="HESABIMI SİL"
              className="w-full px-4 py-2.5 bg-cream border border-stone-brand rounded-xl text-xs font-mono text-neutral-900 uppercase focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-red-600"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText('');
                }}
                className="px-4 py-2 bg-cream hover:bg-[#F0EBE1] text-neutral-800 text-xs font-bold uppercase rounded-xl transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting || deleteConfirmText !== 'HESABIMI SİL'}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold uppercase rounded-xl transition-colors shadow-xs"
              >
                {isDeleting ? 'Siliniyor...' : 'Onayla ve Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
