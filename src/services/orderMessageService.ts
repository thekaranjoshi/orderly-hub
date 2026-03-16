import { supabase } from '@/lib/supabase';
import { OrderMessage } from '@/types';

const mapOrderMessage = (row: any): OrderMessage => ({
  id: row.id,
  orderId: row.order_id,
  senderUserId: row.sender_user_id,
  senderRole: row.sender_role,
  message: row.message,
  createdAt: row.created_at,
});

export const orderMessageService = {
  listByOrder: async (orderId: string): Promise<OrderMessage[]> => {
    const { data, error } = await supabase
      .from('order_messages')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data || []).map(mapOrderMessage);
  },

  create: async (payload: {
    orderId: string;
    senderUserId: string;
    senderRole: 'admin' | 'customer';
    message: string;
  }): Promise<OrderMessage> => {
    const trimmedMessage = payload.message.trim();
    if (!trimmedMessage) {
      throw new Error('Message is required');
    }

    const { data, error } = await supabase
      .from('order_messages')
      .insert({
        order_id: payload.orderId,
        sender_user_id: payload.senderUserId,
        sender_role: payload.senderRole,
        message: trimmedMessage,
      })
      .select('*')
      .single();

    if (error) throw error;

    return mapOrderMessage(data);
  },
};
