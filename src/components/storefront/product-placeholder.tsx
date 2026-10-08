import React from 'react';
import { HangerIcon } from '@/components/ui/icons';

interface ProductPlaceholderProps {
  className?: string;
  iconClassName?: string;
}

/**
 * Luxury apparel placeholder for products without an image.
 * Replaces generic/raw emoji placeholders with a refined aesthetic container and hanger icon.
 */
export function ProductPlaceholder({
  className = 'w-full h-full flex flex-col items-center justify-center bg-sand text-neutral-400',
  iconClassName = 'w-8 h-8 opacity-60',
}: ProductPlaceholderProps) {
  return (
    <div className={className} aria-label="Görsel bulunmuyor" role="img">
      <HangerIcon className={iconClassName} />
    </div>
  );
}
