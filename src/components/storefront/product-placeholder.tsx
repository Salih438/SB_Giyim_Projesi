import { SBMonogram } from '@/components/ui/sb-monogram';

interface ProductPlaceholderProps {
  className?: string;
  iconClassName?: string;
}

/**
 * Keeps the image area stable when a product does not have a usable photo.
 */
export function ProductPlaceholder({
  className = 'w-full h-full flex items-center justify-center bg-sand text-neutral-600',
  iconClassName = 'w-8 h-8 opacity-60',
}: ProductPlaceholderProps) {
  return (
    <div className={className} aria-label="Görsel bulunmuyor" role="img">
      <SBMonogram className={iconClassName} />
    </div>
  );
}
