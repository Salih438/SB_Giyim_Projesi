import { z } from 'zod';

export const shippingAddressSchema = z.object({
  fullName: z.string().min(2, 'Ad ve soyad en az 2 karakter olmalıdır'),
  addressLine: z.string().min(5, 'Adres en az 5 karakter olmalıdır'),
  city: z.string().min(2, 'Şehir giriniz'),
  district: z.string().min(2, 'İlçe giriniz'),
  postalCode: z.string().min(4, 'Posta kodu en az 4 karakter olmalıdır'),
  phone: z.string().min(10, 'Geçerli bir telefon numarası giriniz'),
});

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;

export const checkoutFormSchema = z.object({
  shippingAddress: shippingAddressSchema,
  deliveryMethod: z.enum(['standard', 'express']).default('standard'),
  couponCode: z.string().min(1).max(50).optional(),
  acceptAgreements: z.boolean().refine((val) => val === true, {
    message: 'Ön Bilgilendirme ve Mesafeli Satış Sözleşmesini onaylamanız gerekmektedir.',
  }),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export type CheckoutFormInput = z.infer<typeof checkoutFormSchema>;

export const createOrderFromCartSchema = z.object({
  cartId: z.string().min(1, 'Cart ID is required'),
  userId: z.string().uuid('Valid user UUID is required'),
  couponCode: z.string().min(1).max(50).optional(),
  shippingAmount: z.number().int().min(0).default(0).optional(),
  shippingAddress: shippingAddressSchema.optional(),
});

export type CreateOrderFromCartInput = z.infer<typeof createOrderFromCartSchema>;

export const getOrderByIdSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
});

export type GetOrderByIdInput = z.infer<typeof getOrderByIdSchema>;

export const listUserOrdersSchema = z.object({
  userId: z.string().uuid('Valid user UUID is required'),
});

export type ListUserOrdersInput = z.infer<typeof listUserOrdersSchema>;

export const listAllOrdersSchema = z.object({
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']).optional(),
});

export type ListAllOrdersInput = z.infer<typeof listAllOrdersSchema>;

export const updateOrderStatusSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
  shippingCarrier: z.string().optional().nullable(),
  trackingNumber: z.string().optional().nullable(),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
