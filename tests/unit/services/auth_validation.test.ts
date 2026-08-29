import { describe, it, expect } from 'vitest';
import {
  customerLoginSchema,
  customerRegisterSchema,
  forgotPasswordSchema,
  updatePasswordSchema,
  adminLoginSchema,
  updateProfileSchema,
} from '@/lib/validations/auth.validation';


describe('Auth Validation Schemas', () => {
  describe('customerLoginSchema', () => {
    it('accepts valid credentials', () => {
      const result = customerLoginSchema.safeParse({
        email: 'user@example.com',
        password: 'securePassword123',
        redirectTo: '/account/orders',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email addresses', () => {
      const result = customerLoginSchema.safeParse({
        email: 'invalid-email',
        password: 'securePassword123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('Geçerli bir e-posta');
      }
    });

    it('rejects passwords shorter than 6 characters', () => {
      const result = customerLoginSchema.safeParse({
        email: 'user@example.com',
        password: '123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('en az 6 karakter');
      }
    });
  });

  describe('customerRegisterSchema', () => {
    it('accepts matching valid passwords and email', () => {
      const result = customerRegisterSchema.safeParse({
        email: 'newuser@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
      expect(result.success).toBe(true);
    });

    it('rejects mismatched password and confirmPassword', () => {
      const result = customerRegisterSchema.safeParse({
        email: 'newuser@example.com',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword456!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('eşleşmiyor');
      }
    });

    it('rejects passwords under 6 characters during registration', () => {
      const result = customerRegisterSchema.safeParse({
        email: 'newuser@example.com',
        password: 'abc',
        confirmPassword: 'abc',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('forgotPasswordSchema', () => {
    it('accepts valid email for recovery request', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'forgot@example.com',
      });
      expect(result.success).toBe(true);
    });

    it('rejects malformed email for recovery request', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'not-an-email',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('updatePasswordSchema', () => {
    it('accepts valid new password pair', () => {
      const result = updatePasswordSchema.safeParse({
        password: 'brandNewPassword999',
        confirmPassword: 'brandNewPassword999',
      });
      expect(result.success).toBe(true);
    });

    it('rejects mismatched new passwords', () => {
      const result = updatePasswordSchema.safeParse({
        password: 'brandNewPassword999',
        confirmPassword: 'typingMistake123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('eşleşmiyor');
      }
    });

    it('rejects new password under 6 characters', () => {
      const result = updatePasswordSchema.safeParse({
        password: '12345',
        confirmPassword: '12345',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('adminLoginSchema', () => {
    it('accepts valid admin credentials', () => {
      const result = adminLoginSchema.safeParse({
        email: 'admin@sbgiyim.com',
        password: 'adminPassword123',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email for admin login', () => {
      const result = adminLoginSchema.safeParse({
        email: 'admin-invalid',
        password: 'adminPassword123',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('updateProfileSchema with Fashion Preferences & Consents', () => {
    it('accepts valid profile with sizing preferences and marketing consents', () => {
      const result = updateProfileSchema.safeParse({
        fullName: 'Salih Kaya',
        phone: '05551234567',
        birthDate: '1995-06-15',
        gender: 'MALE',
        topSize: 'L',
        bottomSize: '32',
        shoeSize: '43',
        consentEmail: true,
        consentSms: false,
      });
      expect(result.success).toBe(true);
    });

    it('accepts minimal profile updates without optional sizing', () => {
      const result = updateProfileSchema.safeParse({
        fullName: 'Ayşe Yılmaz',
        phone: '',
      });
      expect(result.success).toBe(true);
    });

    it('rejects fullName shorter than 2 characters', () => {
      const result = updateProfileSchema.safeParse({
        fullName: 'A',
      });
      expect(result.success).toBe(false);
    });
  });
});

