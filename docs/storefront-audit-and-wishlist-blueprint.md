# Comprehensive Storefront Deep-Audit & Wishlist Architecture Blueprint

## Executive Summary
This audit provides a deep-dive exploration of the storefront navigation layer, state synchronization, and feature inventory across **SB Giyim**. While the foundational 4-layer architecture is solid and type-safe, key storefront capabilities—notably a dedicated **Favorites / Wishlist Portal (`/favorites`)**, full wishlist synchronization on PDP, and comprehensive user account routing in the Navbar—are missing or misrouted.

---

## 1. Navbar & Header Subsystem Audit (`storefront-navbar.tsx`)

| Component / Subsystem | Current State | Defect / Limitation | Severity |
|---|---|---|---|
| **Wishlist Trigger (Heart Icon)** | `<Link href="/products">` | Hardcoded redirect to `/products`. Clicking the heart icon navigates to the generic catalog instead of displaying the user's saved items. | 🔴 P1 (Defect) |
| **User Account Dropdown Menu** | Displays `Hesabım` (`/account`) & `Siparişlerim` (`/account/orders`) | Missing links to `Adreslerim` (`/account/addresses`), `Favorilerim` (`/favorites`), and `Gizlilik & KVKK` (`/account/privacy`). | 🟡 P2 (UX Gap) |
| **Mobile Drawer Navigation** | Renders only category links | Missing shortcuts for logged-in user profile, order history, saved addresses, and favorites. | 🟡 P2 (UX Gap) |
| **Mega Menu Dropdown** | Desktop hover dropdown with categories & editorial promo banner | Works cleanly with viewport bounding, but lacks active subcategory indicator when viewing a specific subcategory. | 🟢 P3 (Polish) |
| **Search Interaction** | Desktop inline form + Mobile full-width overlay | Correctly encodes URI components and handles ESC key; supports Turkish characters (`ç, ğ, ı, ö, ş, ü`). | 🟢 Working |
| **Cart Bag Trigger** | Slide-over drawer trigger with live badge | Fully synchronized via `CartProvider` and `useSyncExternalStore`. Zero hydration mismatch. | 🟢 Working |

---

## 2. Wishlist / Favorites Architecture Blueprint

### Current Status
- `src/lib/hooks/use-wishlist.ts`: Manages product IDs in `localStorage` with `useSyncExternalStore` and dispatches `sb_wishlist_updated` custom events.
- `ProductCard.tsx`: Has heart toggle button on card image stage.
- **MISSING**:
  1. No `/favorites` route exists in `src/app/(storefront)/`.
  2. `ProductDetailView.tsx` (PDP) does NOT have a Wishlist button next to "Sepete Ekle".
  3. No Server Action to batch fetch wishlisted product details by ID array (`getWishlistProductsAction`).

### Proposed Solution Architecture
```mermaid
graph TD
    NavbarHeart[Navbar Heart Icon] -->|Link to /favorites| FavoritesPage[/favorites Page]
    ProductCard[Product Card Heart Toggle] -->|Update localStorage + Event| WishlistHook[useWishlist Hook]
    PDPHeart[PDP Heart Toggle Button] -->|Update localStorage + Event| WishlistHook
    WishlistHook -->|IDs: id1, id2, ...| FavoritesPage
    FavoritesPage -->|Server Action: getProductsByIds| ProductService[ProductService.getByIds]
    FavoritesPage -->|Render| FavoritesGrid[Editorial Product Grid + Quick Add to Cart + 1-Click Remove]
```

### Required Files & Changes
1. **Server Action & Domain Layer**:
   - Add `getByIds(ids: string[])` to `IProductRepository`, `PrismaProductRepository`, and `ProductService`.
   - Create `getWishlistProductsAction(productIds: string[])` in `src/lib/actions/storefront.wishlist.actions.ts`.
2. **Dedicated Storefront Route (`/favorites`)**:
   - Create `src/app/(storefront)/favorites/page.tsx` with responsive luxury editorial layout:
     - Header: "Favorilerim" with item counter.
     - Product grid with quick-add to cart, color/size info, and 1-click remove (`✕`).
     - "Tümünü Temizle" (Clear All) bulk action.
     - Editorial empty state with icon and "Koleksiyonları Keşfet" link.
3. **Product Detail Page (PDP) Integration**:
   - In `src/components/storefront/product-detail-view.tsx`, add a dedicated Heart action button next to "Sepete Ekle" (`<button onClick={() => toggleWishlist(product.id)}>`).
4. **Navbar Synchronization**:
   - Update `storefront-navbar.tsx` heart link to `/favorites`.
   - Add `Favorilerim` link to User Profile dropdown and Mobile menu drawer.

---

## 3. Master Feature Gap Analysis Matrix

| Subsystem | Feature | Priority | Status | Remediation Details |
|---|---|:---:|:---:|---|
| **Discovery & Navigation** | Dedicated Wishlist Page (`/favorites`) | **P1** | ⛔ MISSING | Build full-featured favorites portal with grid, quick add-to-cart, remove action, and empty state. |
| **Product Detail Page** | PDP Wishlist Toggle Button | **P1** | ⛔ MISSING | Add heart button alongside "Sepete Ekle" on `/products/[id]`. |
| **Discovery & Navigation** | Navbar Wishlist Link Fix | **P1** | 🔴 BUG | Fix hardcoded `/products` URL in navbar heart icon to `/favorites`. |
| **Account & Identity** | Navbar User Dropdown Links | **P2** | 🟡 PARTIAL | Add `Adreslerim`, `Favorilerim`, and `Gizlilik & KVKK` to user menu and mobile drawer. |
| **Catalog & Discovery** | Multi-Attribute Filter (In-Stock Only) | **P2** | 🟡 PARTIAL | Add "Sadece Stoktakiler" toggle to `ProductFilterSidebar`. |
| **Product Detail Page** | Social Share / Link Copy | **P3** | ⛔ MISSING | Add 1-click "Ürünü Paylaş" (WhatsApp, X, Link Copy) button on PDP. |
| **Cart & Checkout** | Estimated Delivery Date Notice | **P3** | 🟡 PARTIAL | Display dynamic estimated delivery window (e.g. "Tahmini Teslimat: 1-3 İş Günü") in Checkout and Cart Drawer. |
| **Account & Orders** | Order Invoice PDF Download Action | **P3** | ⛔ MISSING | Add printable order receipt view/action on `/account/orders`. |

---

## 4. Step-by-Step Remediation Sequence

1. **Step 1: Domain & Repository Layer (Wishlist Batch Retrieval)**
   - Implement `getByIds(ids: string[])` in `IProductRepository`, `PrismaProductRepository`, and `ProductService`.
   - Create `getWishlistProductsAction` in `src/lib/actions/storefront.wishlist.actions.ts`.
2. **Step 2: Build Dedicated Favorites Portal (`/favorites`)**
   - Create `src/app/(storefront)/favorites/page.tsx` and `src/components/storefront/favorites-view.tsx` with editorial layout, quick-add, and empty state.
3. **Step 3: PDP Wishlist Toggle Integration**
   - Update `src/components/storefront/product-detail-view.tsx` to include the Wishlist heart button next to the Add to Cart button.
4. **Step 4: Navbar Navigation Hardening**
   - Update `src/components/storefront/storefront-navbar.tsx` heart link to `/favorites`.
   - Add missing links (`/account/addresses`, `/favorites`, `/account/privacy`) to User Dropdown and Mobile Navigation Drawer.
5. **Step 5: Catalog Polish & In-Stock Filter**
   - Add "Sadece Stokta Olanlar" filter checkbox in `src/components/storefront/product-filter-sidebar.tsx`.
6. **Step 6: Automated Verification & Unit Tests**
   - Add unit tests for `getByIds` in `tests/unit/services/product.service.test.ts`.
   - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
