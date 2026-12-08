export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const DEFAULT_VERCEL_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Reserves room for multipart overhead on Vercel's default request limit. */
export function getProductImageUploadLimit(): number {
  return process.env.VERCEL === '1' && process.env.VERCEL_SUPPORT_LARGE_REQUEST_BODY !== '1'
    ? DEFAULT_VERCEL_UPLOAD_BYTES
    : MAX_IMAGE_FILE_SIZE_BYTES;
}
