import { z } from 'zod';

export const createReviewSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  rating: z.number().int().min(1, 'En az 1 yıldız seçiniz').max(5, 'En fazla 5 yıldız seçebilirsiniz'),
  title: z.string().max(100).optional().nullable(),
  comment: z.string().min(5, 'Yorum en az 5 karakter olmalıdır').max(2000, 'Yorum en fazla 2000 karakter olabilir'),
  images: z.array(z.string().url('Geçerli bir resim URLsi giriniz')).max(5, 'En fazla 5 görsel ekleyebilirsiniz').optional(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
