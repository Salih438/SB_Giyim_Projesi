'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { uploadProductImageToStorage, type StorageUploadResult } from '../storage/supabase-storage';

export async function uploadProductImageAction(formData: FormData): Promise<StorageUploadResult> {
  try {
    await requireAdminUser();

    const file = formData.get('file') as File | null;
    if (!file) {
      return { success: false, error: 'Dosya seçilmedi' };
    }

    if (file.size > 5 * 1024 * 1024) {
      return { success: false, error: 'Dosya boyutu 5 MB sınırını aşamaz.' };
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    const fileType = file.type || 'image/webp';
    if (!allowedTypes.includes(fileType.toLowerCase())) {
      return {
        success: false,
        error: 'Geçersiz dosya formatı. Yalnızca JPEG, PNG, WebP ve AVIF kabul edilmektedir.',
      };
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return await uploadProductImageToStorage(buffer, file.name, fileType);
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Yükleme başarısız oldu');
    return { success: false, error: message };
  }
}
