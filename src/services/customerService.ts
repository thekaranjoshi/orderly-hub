import { supabase } from '@/lib/supabase';

export const customerService = {
  // existing – keep it
  listAll: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, phone, role');

    if (error) throw error;
    return data || [];
  },

  // ✅ NEW – customers only
  listCustomers: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, phone')
      .eq('role', 'customer')
      .order('name');

    if (error) throw error;
    return data || [];
  },

  createCustomer: async (payload: {
    name: string;
    phone: string;
  }) => {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        name: payload.name,
        phone: payload.phone,
        role: 'customer',
      })
      .select('id, name, phone')
      .single();

    if (error) throw error;
    return data;
  }
};
