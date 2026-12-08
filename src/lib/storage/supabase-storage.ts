import { createSupabaseAdminClient } from '../supabase/server';
import { validateProductImage } from './product-image';

export interface StorageUploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

/**
 * Stores an image from the authorized admin action and returns its public URL.
 */
export async function uploadProductImageToStorage(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string = 'image/webp',
): Promise<StorageUploadResult> {
  try {
    const validated = await validateProductImage(fileBuffer, fileName, contentType.toLowerCase());
    if (!validated.valid) return { success: false, error: validated.error };

    const supabase = createSupabaseAdminClient();
    const uniqueFileName = `${crypto.randomUUID()}_${validated.fileName}`;
    const filePath = `products/${uniqueFileName}`;

    const { data, error } = await supabase.storage
      .from('product-images')
      .upload(filePath, validated.buffer, {
        contentType: validated.contentType,
      });

    if (error) {
      console.error('[Storage] Product image upload was rejected');
      return { success: false, error: 'Görsel depoya kaydedilemedi.' };
    }

    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(data.path);

    return {
      success: true,
      url: publicUrlData.publicUrl,
      path: data.path,
    };
  } catch (err: unknown) {
    console.error('[Storage] Product image upload failed', err instanceof Error ? err.name : 'Unknown error');
    return { success: false, error: 'Görsel depoya kaydedilemedi.' };
  }
}
