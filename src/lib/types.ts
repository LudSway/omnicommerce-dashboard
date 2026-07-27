export type StaffRole =
  | 'OWNER'
  | 'ADMINISTRATOR'
  | 'MANAGER'
  | 'SALES_AGENT'
  | 'CUSTOMER_SERVICE'
  | 'DELIVERY_OFFICER';

export type PaymentTimingPolicy = 'PREPAID_ONLY' | 'COD_ONLY' | 'CUSTOMER_CHOICE';
export type PaymentTiming = 'PREPAID' | 'CASH_ON_DELIVERY';

export type OrderStatus =
  | 'NEW'
  | 'CONFIRMED'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'READY'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export type Channel = 'WHATSAPP' | 'INSTAGRAM' | 'FACEBOOK_MESSENGER';
export type MessageDirection = 'INBOUND' | 'OUTBOUND';

export interface Message {
  id: string;
  conversationId: string;
  direction: MessageDirection;
  body: string;
  externalMessageId?: string | null;
  sentByStaffId?: string | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  businessId: string;
  customerId: string;
  channel: Channel;
  externalThreadId: string;
  assignedToId?: string | null;
  labels: string[];
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: Customer;
  assignedTo?: { id: string; name: string } | null;
  messages?: Message[];
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone?: string | null;
  logoUrl?: string | null;
  address?: string | null;
  currency: string;
  paymentTimingPolicy: PaymentTimingPolicy;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  businessId: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  name: string;
  value: string;
  sku: string;
  priceDelta: number;
  stockQty: number;
}

export interface Product {
  id: string;
  businessId: string;
  categoryId?: string | null;
  name: string;
  description?: string | null;
  sku: string;
  basePrice: number;
  stockQty: number;
  images: string[];
  isActive: boolean;
  variants: ProductVariant[];
  category?: { id: string; name: string } | null;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
}

export type PaymentMethod = 'MOBILE_MONEY' | 'BANK_TRANSFER' | 'CASH' | 'CARD';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionRef?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product?: { id: string; name: string };
}

export interface Order {
  id: string;
  businessId: string;
  customerId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentTiming: PaymentTiming;
  subtotal: number;
  deliveryFee: number;
  discountTotal: number;
  total: number;
  deliveryAddress?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  customer?: Customer;
  payments?: Payment[];
}
