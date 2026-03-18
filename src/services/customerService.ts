import { supabase } from '@/lib/supabase';
import { CustomerSummary } from '@/types';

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
  listCustomers: async (): Promise<CustomerSummary[]> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, phone')
      .eq('role', 'customer')
      .order('name');

    if (error) throw error;
    return data || [];
  },

  listCustomersPage: async (params?: { limit?: number; offset?: number; search?: string }) => {
    const limit = params?.limit ?? 10;
    const offset = params?.offset ?? 0;
    const search = params?.search?.trim();

    let query = supabase
      .from('profiles')
      .select('id, name, phone', { count: 'exact' })
      .eq('role', 'customer')
      .order('name')
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: (data || []) as CustomerSummary[],
      count: count || 0,
    };
  },

  createCustomer: async (payload: {
    name: string;
    phone: string;
  }): Promise<CustomerSummary> => {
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
  },

  updateCustomer: async (payload: CustomerSummary) => {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        name: payload.name,
        phone: payload.phone,
      })
      .eq('id', payload.id)
      .select('id, name, phone')
      .single();

    if (error) throw error;
    return data as CustomerSummary;
  },
};
