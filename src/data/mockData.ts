import { Product, Order, Address, User, OrderItem } from '@/types';

export const mockProducts: Product[] = [
  {
    id: '1',
    name: 'Organic Cotton T-Shirt',
    description: 'Premium quality organic cotton t-shirt, available in multiple colors. Perfect for everyday wear.',
    imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'Wireless Bluetooth Headphones',
    description: 'High-fidelity wireless headphones with noise cancellation and 30-hour battery life.',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'Stainless Steel Water Bottle',
    description: 'Eco-friendly 750ml insulated water bottle. Keeps drinks cold for 24 hours or hot for 12 hours.',
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '4',
    name: 'Leather Messenger Bag',
    description: 'Handcrafted genuine leather messenger bag with laptop compartment. Perfect for professionals.',
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '5',
    name: 'Smart Fitness Watch',
    description: 'Track your health with heart rate monitoring, GPS, and 7-day battery life.',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: '6',
    name: 'Ceramic Coffee Mug Set',
    description: 'Set of 4 handmade ceramic mugs in earthy tones. Microwave and dishwasher safe.',
    imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

export const mockAddresses: Address[] = [
  { id: '1', userId: '3', label: 'Home', addressText: '123 Main Street, Apt 4B, New York, NY 10001', isDefault: true },
  { id: '2', userId: '3', label: 'Office', addressText: '456 Business Ave, Floor 12, New York, NY 10002', isDefault: false },
];

export const mockOrders: Order[] = [
  {
    id: '1',
    userId: '3',
    addressId: '1',
    status: 'delivered',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '2',
    userId: '3',
    addressId: '1',
    status: 'in_transit',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const mockOrderItems: OrderItem[] = [
  { id: '1', orderId: '1', productId: '1', quantity: 2 },
  { id: '2', orderId: '1', productId: '3', quantity: 1 },
  { id: '3', orderId: '2', productId: '2', quantity: 1 },
  { id: '4', orderId: '2', productId: '5', quantity: 1 },
];

export const mockCustomers: User[] = [
  { id: '3', name: 'John Customer', email: 'john@example.com', phone: '1000000003', role: 'customer', createdAt: new Date().toISOString() },
  { id: '4', name: 'Jane Smith', email: 'jane@example.com', phone: '1000000004', role: 'customer', createdAt: new Date().toISOString() },
  { id: '5', name: 'Bob Wilson', email: 'bob@example.com', phone: '1000000005', role: 'customer', createdAt: new Date().toISOString() },
];
