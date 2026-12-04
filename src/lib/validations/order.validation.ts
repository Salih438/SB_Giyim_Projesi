import { z } from 'zod';

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad ve soyad en az 2 karakter olmalıdır').max(150),
  addressLine: z.string().trim().min(5, 'Adres en az 5 karakter olmalıdır').max(500),
  city: z.string().trim().min(2, 'Şehir giriniz').max(100),
  district: z.string().trim().min(2, 'İlçe giriniz').max(100),
  postalCode: z.string().trim().min(4, 'Posta kodu en az 4 karakter olmalıdır').max(20),
  phone: z.string().trim().min(10, 'Geçerli bir telefon numarası giriniz').max(30),
});

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;

export const checkoutFormSchema = z.object({
  checkoutKey: z.string().uuid(),
  shippingAddress: shippingAddressSchema,
  deliveryMethod: z.enum(['standard', 'express']).default('standard'),
  couponCode: z.string().min(1).max(50).optional(),
  acceptAgreements: z.literal(true, {
    errorMap: () => ({ message: 'Demo siparişini açıkça onaylamanız gerekiyor.' }),
  }),
}).strict();

export type CheckoutFormInput = z.infer<typeof checkoutFormSchema>;

/** Validates the server-derived identities together with the customer's checkout payload. */
export const startDemoCheckoutSchema = checkoutFormSchema.extend({
  userId: z.string().uuid(),
  cartId: z.string().min(1).max(100),
});

export type StartDemoCheckoutInput = z.infer<typeof startDemoCheckoutSchema>;

export const createOrderFromCartSchema = z.object({
  cartId: z.string().min(1, 'Cart ID is required'),
  userId: z.string().uuid('Valid user UUID is required'),
  couponCode: z.string().min(1).max(50).optional(),
  shippingAmount: z.number().int().min(0).default(0).optional(),
  shippingAddress: shippingAddressSchema.optional(),
});

export type CreateOrderFromCartInput = z.infer<typeof createOrderFromCartSchema>;

export const getOrderByIdSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required').max(100),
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
