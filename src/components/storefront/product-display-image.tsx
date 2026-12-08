'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { canOptimizeProductPhoto, storefrontPhotoUrl } from '@/lib/catalog/demo-catalog-image';
import { ProductPlaceholder } from './product-placeholder';

type ProductDisplayImageProps = Omit<ImageProps, 'src' | 'onError'> & {
  src?: string | null;
  placeholderClassName?: string;
};

/** Preserves the photo frame when its URL is missing or no longer loads. */
export function ProductDisplayImage({ src, alt, placeholderClassName, ...props }: ProductDisplayImageProps) {
  const url = storefrontPhotoUrl(src);
  const [failedUrl, setFailedUrl] = useState<string>();

  if (!url || failedUrl === url) return <ProductPlaceholder iconClassName={placeholderClassName} />;

  return <Image {...props} src={url} alt={alt} unoptimized={props.unoptimized || !canOptimizeProductPhoto(url)} onError={() => setFailedUrl(url)} />;
}
