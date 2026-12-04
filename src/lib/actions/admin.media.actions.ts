'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { z } from 'zod';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_FILE_SIZE_BYTES, uploadProductImageToStorage, type StorageUploadResult } from '../storage/supabase-storage';

const uploadFile = z.instanceof(File, { message: 'Dosya seçilmedi.' })
  .refine((file) => file.size > 0 && file.size <= MAX_IMAGE_FILE_SIZE_BYTES, 'Dosya boş veya 5 MB sınırını aşıyor.')
  .refine((file) => ALLOWED_IMAGE_MIME_TYPES.includes(file.type.toLowerCase()), 'Yalnızca JPEG, PNG, WebP ve AVIF kabul edilir.');

/** Accepts product images from a signed-in administrator. */
export async function uploadProductImageAction(formData: FormData): Promise<StorageUploadResult> {
  try {
    await requireAdminUser();

    const parsed = uploadFile.safeParse(formData.get('file'));
    if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Geçersiz dosya.' };
    const file = parsed.data;
    return await uploadProductImageToStorage(Buffer.from(await file.arrayBuffer()), file.name, file.type);
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Yükleme başarısız oldu');
    return { success: false, error: message };
  }
}
