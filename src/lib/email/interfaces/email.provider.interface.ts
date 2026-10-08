import type { OrderEntity } from '@/lib/repositories/interfaces/types';

export interface SendOrderConfirmationParams {
  to: string;
  order: OrderEntity;
  customerName?: string;
}

export interface SendShippingUpdateParams {
  to: string;
  order: OrderEntity;
  carrier: string;
  trackingNumber: string;
  customerName?: string;
}

export interface SendPasswordResetParams {
  to: string;
  resetUrl: string;
  customerName?: string;
}

export interface SendOrderCancellationParams {
  to: string;
  order: OrderEntity;
  customerName?: string;
  reason?: string;
}

export interface SendOrderRefundParams {
  to: string;
  order: OrderEntity;
  refundAmount: number; // in kuruş
  customerName?: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface IEmailProvider {
  readonly name: string;
  sendOrderConfirmation(params: SendOrderConfirmationParams): Promise<EmailSendResult>;
  sendShippingUpdate(params: SendShippingUpdateParams): Promise<EmailSendResult>;
  sendPasswordReset(params: SendPasswordResetParams): Promise<EmailSendResult>;
  sendOrderCancellation(params: SendOrderCancellationParams): Promise<EmailSendResult>;
  sendOrderRefund(params: SendOrderRefundParams): Promise<EmailSendResult>;
}
