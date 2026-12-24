export type UserRole = 'admin' | 'employee' | 'customer';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  addressText: string;
  isDefault: boolean;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  isActive: boolean;
  createdAt: string;
}

export type OrderStatus = 'ordered' | 'packed' | 'dispatched' | 'in_transit' | 'delivered';

export interface Order {
  id: string;
  userId: string;
  addressId: string | null;
  status: OrderStatus;
  instructions?: string;
  comment?: string;
  createdAt: string;
  user?: User;
  address?: Address;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  product?: Product;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: Product;
}

export interface OrderMessage {
  id: string;
  orderId: string;
  senderUserId: string;
  senderRole: 'admin' | 'customer';
  message: string;
  createdAt: string;
}
