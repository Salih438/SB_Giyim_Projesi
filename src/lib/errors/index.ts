/**
 * Domain and Application Errors — SB_Giyim_Projesi
 *
 * All custom errors extend AppError for predictable status codes
 * and structured error responses.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_SERVER_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  public readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}

/** Indicates that a different request already owns the cart's pending checkout. */
export class CheckoutInProgressError extends AppError {
  constructor() {
    super('Bu sepet için bekleyen bir ödeme var. Siparişlerim sayfasından devam edin.', 409, 'CHECKOUT_IN_PROGRESS');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden: Insufficient permissions') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code = 'RESOURCE_NOT_FOUND') {
    super(message, 404, code);
  }
}

export class ProductNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super(`Product not found: ${identifier}`, 'PRODUCT_NOT_FOUND');
  }
}

export class CategoryNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super(`Category not found: ${identifier}`, 'CATEGORY_NOT_FOUND');
  }
}

export class VariantNotFoundError extends NotFoundError {
  constructor(variantId: string) {
    super(`Variant not found: ${variantId}`, 'VARIANT_NOT_FOUND');
  }
}

export class CartNotFoundError extends NotFoundError {
  constructor(cartId: string) {
    super(`Cart not found: ${cartId}`, 'CART_NOT_FOUND');
  }
}

export class OrderNotFoundError extends NotFoundError {
  constructor(orderId: string) {
    super(`Order not found: ${orderId}`, 'ORDER_NOT_FOUND');
  }
}

export class ProfileNotFoundError extends NotFoundError {
  constructor(profileId: string) {
    super(`Profile not found: ${profileId}`, 'PROFILE_NOT_FOUND');
  }
}

export class InsufficientStockError extends AppError {
  public readonly variantId: string;
  public readonly requested: number;
  public readonly available: number;

  constructor(variantId: string, requested: number, available: number) {
    super(
      `Insufficient stock for variant ${variantId}. Requested: ${requested}, Available: ${available}`,
      400,
      'INSUFFICIENT_STOCK',
    );
    this.variantId = variantId;
    this.requested = requested;
    this.available = available;
  }
}

export class UnauthorizedCartAccessError extends AppError {
  constructor(message = 'Unauthorized access to cart') {
    super(message, 403, 'UNAUTHORIZED_CART_ACCESS');
  }
}

export class UnauthorizedOrderAccessError extends AppError {
  constructor(orderId?: string) {
    super(
      orderId
        ? `Access to order '${orderId}' is not permitted for this user`
        : 'Access to this order is not permitted',
      403,
      'UNAUTHORIZED_ORDER_ACCESS',
    );
  }
}


export class EmptyCartCheckoutError extends AppError {
  constructor() {
    super('Cannot checkout an empty cart', 400, 'EMPTY_CART_CHECKOUT');
  }
}

export class InvalidOrderStatusTransitionError extends AppError {
  public readonly currentStatus: string;
  public readonly targetStatus: string;

  constructor(currentStatus: string, targetStatus: string) {
    super(
      `Cannot transition order from '${currentStatus}' to '${targetStatus}'`,
      400,
      'INVALID_ORDER_STATUS_TRANSITION',
    );
    this.currentStatus = currentStatus;
    this.targetStatus = targetStatus;
  }
}

export class CategoryHasChildrenError extends AppError {
  constructor(categoryId: string) {
    super(
      `Cannot delete category '${categoryId}' because it still has child categories`,
      400,
      'CATEGORY_HAS_CHILDREN',
    );
  }
}

export class CategoryHasProductsError extends AppError {
  constructor(categoryId: string) {
    super(
      `Cannot delete category '${categoryId}' because products are still assigned to it. Bu kategoriye bağlı ürünler bulunmaktadır, silinemez.`,
      400,
      'CATEGORY_HAS_PRODUCTS',
    );
  }
}

export class CouponNotFoundError extends NotFoundError {
  constructor(codeOrId: string) {
    super(`Coupon not found: ${codeOrId}`, 'COUPON_NOT_FOUND');
  }
}

export class CouponInactiveError extends AppError {
  constructor(code: string) {
    super(`Coupon '${code}' is no longer active`, 400, 'COUPON_INACTIVE');
  }
}

export class CouponExpiredError extends AppError {
  constructor(code: string) {
    super(`Coupon '${code}' has expired`, 400, 'COUPON_EXPIRED');
  }
}

export class CouponLimitReachedError extends AppError {
  constructor(code: string) {
    super(`Coupon '${code}' usage limit has been reached`, 400, 'COUPON_USAGE_LIMIT_REACHED');
  }
}

export class CouponAlreadyUsedError extends AppError {
  constructor(code: string) {
    super(`Bu indirim kuponunu ('${code}') daha önce kullandınız.`, 400, 'COUPON_ALREADY_USED');
  }
}

export class CouponMinAmountNotMetError extends AppError {
  public readonly minAmount: number;
  public readonly currentAmount: number;

  constructor(code: string, minAmount: number, currentAmount: number) {
    super(
      `Coupon '${code}' requires minimum order amount of ${(minAmount / 100).toFixed(2)} TL (current: ${(currentAmount / 100).toFixed(2)} TL)`,
      400,
      'COUPON_MIN_AMOUNT_NOT_MET',
    );
    this.minAmount = minAmount;
    this.currentAmount = currentAmount;
  }
}

