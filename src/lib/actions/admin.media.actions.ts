'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { z } from 'zod';
import { uploadProductImageToStorage, type StorageUploadResult } from '../storage/supabase-storage';
import { ALLOWED_IMAGE_MIME_TYPES } from '../storage/product-image';
import { getProductImageUploadLimit } from '../storage/product-image-limits';

const uploadFile = z.instanceof(File, { message: 'Dosya seçilmedi.' })
  .refine((file) => ALLOWED_IMAGE_MIME_TYPES.includes(file.type.toLowerCase()), 'Yalnızca JPEG, PNG, WebP ve AVIF kabul edilir.');

/** Accepts product images from a signed-in administrator. */
export async function uploadProductImageAction(formData: FormData): Promise<StorageUploadResult> {
  try {
    await requireAdminUser();

    const parsed = uploadFile.safeParse(formData.get('file'));
    if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Geçersiz dosya.' };
    const file = parsed.data;
    const maxBytes = getProductImageUploadLimit();
    if (file.size === 0 || file.size > maxBytes) {
      return { success: false, error: `Dosya boş veya ${maxBytes / 1024 ** 2} MB yükleme sınırını aşıyor.` };
    }
    return await uploadProductImageToStorage(Buffer.from(await file.arrayBuffer()), file.name, file.type);
  } catch (error: unknown) {
    console.warn('[Admin media] Upload action rejected', error instanceof Error ? error.name : 'Unknown error');
    const message = safeActionErrorMessage(error, 'Yükleme başarısız oldu');
    return { success: false, error: message };
  }
}
