import { z } from 'zod';

export const createAddressSchema = z.object({
  title: z.string().min(1, 'Adres başlığı gereklidir (Örn: Ev, İş)').max(50),
  fullName: z.string().min(2, 'Ad ve soyad en az 2 karakter olmalıdır').max(100),
  phone: z.string().min(10, 'Geçerli bir telefon numarası giriniz').max(20),
  city: z.string().min(2, 'Şehir giriniz').max(50),
  district: z.string().min(2, 'İlçe giriniz').max(50),
  fullAddress: z.string().min(5, 'Açık adres en az 5 karakter olmalıdır').max(500),
  postalCode: z.string().max(10).optional().nullable(),
  isDefault: z.boolean().default(false),
});

export type CreateAddressInput = z.infer<typeof createAddressSchema>;

export const updateAddressSchema = createAddressSchema.partial().extend({
  id: z.string().min(1, 'Address ID is required'),
});

export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
