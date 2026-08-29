'use server';

import { requireAdminUser } from '../auth/admin-guard';
import { uploadProductImageToStorage, type StorageUploadResult } from '../storage/supabase-storage';

export async function uploadProductImageAction(formData: FormData): Promise<StorageUploadResult> {
  try {
    await requireAdminUser();

    const file = formData.get('file') as File | null;
    if (!file) {
      return { success: false, error: 'Dosya seçilmedi' };
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return await uploadProductImageToStorage(buffer, file.name, file.type || 'image/webp');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Yükleme başarısız oldu';
    return { success: false, error: message };
  }
}
