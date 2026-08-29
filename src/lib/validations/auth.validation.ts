import { z } from 'zod';

export const customerLoginSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  redirectTo: z.string().optional(),
});

export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;

export const customerRegisterSchema = z
  .object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
    password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
    confirmPassword: z.string().min(6, 'Şifre tekrarı gereklidir'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Şifreler birbiriyle eşleşmiyor',
    path: ['confirmPassword'],
  });

export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const updatePasswordSchema = z
  .object({
    password: z.string().min(6, 'Yeni şifre en az 6 karakter olmalıdır'),
    confirmPassword: z.string().min(6, 'Şifre tekrarı gereklidir'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Şifreler birbiriyle eşleşmiyor',
    path: ['confirmPassword'],
  });

export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;

export const adminLoginSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Ad Soyad en az 2 karakter olmalıdır').max(100).optional(),
  phone: z.string().min(10, 'Geçerli bir telefon numarası giriniz').max(20).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['MALE', 'FEMALE', 'UNSPECIFIED']).optional(),
  topSize: z.enum(['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']).optional().or(z.literal('')),
  bottomSize: z.string().max(10).optional().or(z.literal('')),
  shoeSize: z.string().max(10).optional().or(z.literal('')),
  consentEmail: z.boolean().optional(),
  consentSms: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;


