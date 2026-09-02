import { createSupabaseServerClient } from '../supabase/server';

export interface StorageUploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Uploads a product image to Supabase Storage bucket 'product-images'
 * and returns the permanent public URL.
 */
export async function uploadProductImageToStorage(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string = 'image/webp',
): Promise<StorageUploadResult> {
  try {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(contentType.toLowerCase())) {
      return {
        success: false,
        error: 'Geçersiz dosya formatı. Yalnızca JPEG, PNG, WebP ve AVIF formatları kabul edilmektedir.',
      };
    }

    if (fileBuffer.length > MAX_IMAGE_FILE_SIZE_BYTES) {
      return {
        success: false,
        error: 'Dosya boyutu 5 MB sınırını aşamaz.',
      };
    }

    const supabase = await createSupabaseServerClient();
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_').toLowerCase();
    const uniqueFileName = `${Date.now()}_${sanitizedName}`;
    const filePath = `products/${uniqueFileName}`;

    const { data, error } = await supabase.storage
      .from('product-images')
      .upload(filePath, fileBuffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      console.error('[Storage] Upload error:', error.message);
      return { success: false, error: error.message };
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
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Storage] Exception during upload:', message);
    return { success: false, error: message };
  }
}
