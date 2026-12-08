import { ImageResponse } from 'next/og';
import { SBMonogram } from '@/components/ui/sb-monogram';

export const size = { width: 48, height: 48 };
export const contentType = 'image/png';

/** Generates the browser icon from the storefront's monogram. */
export default function Icon() {
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', backgroundColor: '#24201c' }}>
      <SBMonogram width={44} height={44} color="#f3e8d1" />
    </div>,
    size,
  );
}
