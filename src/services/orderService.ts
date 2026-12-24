import { supabase } from '@/lib/supabase';
import { Order, OrderItem, OrderStatus } from '@/types';
import { canTransitionOrderStatus } from '@/lib/orderStatus';

export const orderService = {
  create: async (payload: {
  userId: string;
  addressId?: string | null;
  instructions?: string;
  items: { productId: string; quantity: number }[];
}) => {
  // 1. Create order
  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      user_id: payload.userId,
      address_id: payload.addressId || null,
      status: 'ordered',
      instructions: payload.instructions?.trim() || null,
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
      addressId: o.address_id || null,
      status: o.status,
      instructions: o.instructions ?? '',
      comment: o.comment ?? '',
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
    addressId: o.address_id || null,
    status: o.status,
    instructions: o.instructions ?? '',
    comment: o.comment ?? '',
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

  updateStatus: async (orderId: string, status: OrderStatus) => {
    const { data: currentOrder, error: currentOrderError } = await supabase
      .from('orders')
      .select('status')
      .eq('id', orderId)
      .single();

    if (currentOrderError) throw currentOrderError;

    const currentStatus = currentOrder.status as OrderStatus;
    if (!canTransitionOrderStatus(currentStatus, status)) {
      throw new Error('Invalid order status transition');
    }

    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId);

    if (error) throw error;
  },

  updateComment: async (orderId: string, comment: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ comment: comment.trim() })
      .eq('id', orderId);

    if (error) throw error;
  },

  updateInstructions: async (orderId: string, instructions: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ instructions: instructions.trim() || null })
      .eq('id', orderId)
      .in('status', ['ordered', 'packed']);

    if (error) throw error;
  },

  updateItemQuantity: async (orderItemId: string, quantity: number) => {
    const { data: item, error: itemError } = await supabase
      .from('order_items')
      .select('order_id')
      .eq('id', orderItemId)
      .single();

    if (itemError) throw itemError;

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('status')
      .eq('id', item.order_id)
      .single();

    if (orderError) throw orderError;
    if (!['ordered', 'packed'].includes(order.status)) {
      throw new Error('Order can no longer be modified');
    }

    if (quantity <= 0) {
      const { error } = await supabase
        .from('order_items')
        .delete()
        .eq('id', orderItemId);
      if (error) throw error;
      return;
    }

    const { error } = await supabase
      .from('order_items')
      .update({ quantity })
      .eq('id', orderItemId);

    if (error) throw error;
  },

  addItem: async (orderId: string, productId: string, quantity: number) => {
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('status')
      .eq('id', orderId)
      .single();

    if (orderError) throw orderError;
    if (!['ordered', 'packed'].includes(order.status)) {
      throw new Error('Order can no longer be modified');
    }

    const { data: existing, error: existingError } = await supabase
      .from('order_items')
      .select('id, quantity')
      .eq('order_id', orderId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing) {
      await orderService.updateItemQuantity(existing.id, existing.quantity + quantity);
      return;
    }

    const { error } = await supabase
      .from('order_items')
      .insert({
        order_id: orderId,
        product_id: productId,
        quantity,
      });

    if (error) throw error;
  },

  remove: async (orderId: string) => {
    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', orderId)
      .in('status', ['ordered', 'packed']);

    if (error) throw error;
  },
};
