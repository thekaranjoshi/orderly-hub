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
};
