import { supabase } from '@/lib/supabase';
import { Order, OrderItem } from '@/types';

export const orderService = {
  create: async (payload: {
  userId: string;
  addressId: string;
  items: { productId: string; quantity: number }[];
}) => {
  // 1. Create order
  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      user_id: payload.userId,
      address_id: payload.addressId,
      status: 'ordered',
    })
    .select()
    .single();

  if (error) throw error;

  // 2. Create order items
  const orderItems = payload.items.map(i => ({
    order_id: order.id,
    product_id: i.productId,
    quantity: i.quantity,
  }));

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems);

  if (itemsError) throw itemsError;
},

  listAll: async (): Promise<Order[]> => {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(o => ({
      id: o.id,
      userId: o.user_id,
      addressId: o.address_id,
      status: o.status,
      createdAt: o.created_at,
    }));
  },

  listByUser: async (userId: string): Promise<Order[]> => {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return data.map(o => ({
    id: o.id,
    userId: o.user_id,
    addressId: o.address_id,
    status: o.status,
    createdAt: o.created_at,
  }));
},

  getItemsByOrder: async (orderId: string): Promise<OrderItem[]> => {
    const { data, error } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    if (error) throw error;

    return data.map(i => ({
      id: i.id,
      orderId: i.order_id,
      productId: i.product_id,
      quantity: i.quantity,
    }));
  },

  updateStatus: async (orderId: string, status: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId);

    if (error) throw error;
  },
};
