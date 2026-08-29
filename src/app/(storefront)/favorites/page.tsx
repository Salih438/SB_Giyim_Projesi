import type { Metadata } from 'next';
import { FavoritesView } from '@/components/storefront/favorites-view';

export const metadata: Metadata = {
  title: 'Favorilerim | SB Giyim',
  description: 'Beğendiğiniz ve daha sonra incelemek istediğiniz özel tasarım SB Giyim parçaları.',
};

export default function FavoritesPage() {
  return <FavoritesView />;
}
