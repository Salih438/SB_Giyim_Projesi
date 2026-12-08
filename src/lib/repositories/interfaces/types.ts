/**
 * Core Domain Models and Types — SB_Giyim_Projesi
 *
 * Decoupled from ORM / Database implementation.
 * Used by repository interfaces, services, and tests.
 */

export type UserRole = 'CUSTOMER' | 'ADMIN';

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';

export type PaymentStatus = 'PENDING' | 'REQUIRES_ACTION' | 'SUCCEEDED' | 'FAILED' | 'EXPIRED' | 'REFUNDED';

export type DemoPaymentScenario = 'SUCCESS' | 'DECLINED' | 'INSUFFICIENT_FUNDS' | 'THREE_D_SECURE' | 'ABANDONED';

export type PaymentFailureReason =
  | 'DECLINED' | 'INSUFFICIENT_FUNDS' | 'CHALLENGE_REJECTED' | 'CHALLENGE_TIMEOUT' | 'ABANDONED' | 'CANCELLED';

export type ShippingMethod = 'STANDARD' | 'EXPRESS';

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface ProfileEntity {
  id: string;
  role: UserRole;
  createdAt: Date;
}

export interface AddressEntity {
  id: string;
  userId: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  fullAddress: string;
  postalCode?: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryEntity {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  children?: CategoryEntity[];
  parent?: CategoryEntity | null;
}

export interface InventoryEntity {
  id: string;
  variantId: string;
  quantity: number;
  lowStockThreshold: number;
  variant?: VariantEntity;
}

export interface ProductImageEntity {
  id: string;
  productId: string;
  variantId: string | null;
  url: string;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
  createdAt: Date;
}

export interface ReviewImageEntity {
  id: string;
  reviewId: string;
  url: string;
  createdAt: Date;
}

export interface ReviewEntity {
  id: string;
  productId: string;
  userId: string;
  rating: number; // 1 to 5
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: Date;
  updatedAt: Date;
  profile?: ProfileEntity;
  images?: ReviewImageEntity[];
}

export interface VariantEntity {
  id: string;
  productId: string;
  color: string;
  size: string;
  sku: string;
  deletedAt?: Date | null;
  inventory?: InventoryEntity | null;
  product?: ProductEntity;
  images?: ProductImageEntity[];
}

export interface ProductEntity {
  id: string;
  name: string;
  description: string | null;
  basePrice: number; // in kuruş
  categoryId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  category?: CategoryEntity;
  variants?: VariantEntity[];
  images?: ProductImageEntity[];
  reviews?: ReviewEntity[];
}

export interface CartItemEntity {
  id: string;
  cartId: string;
  variantId: string;
  quantity: number;
  variant?: VariantEntity;
}

export interface CartEntity {
  id: string;
  userId: string | null;
  sessionId: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: CartItemEntity[];
}

export interface OrderItemEntity {
  id: string;
  orderId: string;
  variantId: string;
  quantity: number;
  unitPrice: number; // snapshot in kuruş
  variant?: VariantEntity;
}

export interface PaymentEntity {
  id: string;
  orderId: string;
  provider: string;
  paymentIntentId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  refundId: string | null;
  refundedAmount: number;
  demoScenario?: DemoPaymentScenario | null;
  failureReason?: PaymentFailureReason | null;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShippingAddressSnapshot {
  fullName: string;
  addressLine: string;
  city: string;
  district: string;
  postalCode: string;
  phone: string;
}

export interface OrderEntity {
  id: string;
  userId: string;
  status: OrderStatus;
  totalAmount: number; // snapshot in kuruş
  discountAmount: number; // snapshot in kuruş (0 = no discount)
  couponId?: string | null;
  shippingMethod?: ShippingMethod | null;
  shippingAmount?: number | null; // snapshot in kuruş, null for legacy orders
  shippingAddressSnapshot?: ShippingAddressSnapshot | null;
  shippingCarrier?: string | null;
  trackingNumber?: string | null;
  checkoutCartId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: OrderItemEntity[];
  payment?: PaymentEntity | null;
}

export interface CouponUsageEntity {
  id: string;
  couponId: string;
  userId: string;
  orderId?: string | null;
  createdAt: Date;
}

export interface CouponEntity {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number; // percentage or kuruş
  minOrderAmount: number; // in kuruş
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteSettingEntity {
  id: string;
  key: string;
  value: string;
  updatedAt: Date;
}

export interface CustomPageEntity {
  id: string;
  slug: string;
  title: string;
  content: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductSortBy = 'newest' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';


export interface ProductFilterParams {
  categoryId?: string;
  categoryIds?: string[];
  size?: string;
  color?: string;
  search?: string;
  minPrice?: number; // in kuruş
  maxPrice?: number; // in kuruş
  sortBy?: ProductSortBy;
  inStockOnly?: boolean;
  page?: number;
  limit?: number;
  includeDeleted?: boolean;
}


export interface PaginatedProducts {
  items: ProductEntity[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
