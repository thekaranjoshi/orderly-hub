import { supabase } from '@/lib/supabase';
import { Address } from '@/types';

export const addressService = {
  listByUser: async (userId: string): Promise<Address[]> => {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map(a => ({
      id: a.id,
      userId: a.user_id,
      label: a.label,
      addressText: a.address_text,
      isDefault: a.is_default,
    }));
  },

  create: async (payload: Omit<Address, 'id'>): Promise<Address> => {
  if (payload.isDefault) {
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', payload.userId);
  }

  const { data, error } = await supabase
    .from('addresses')
    .insert({
      user_id: payload.userId,
      label: payload.label,
      address_text: payload.addressText,
      is_default: payload.isDefault,
    })
    .select('*')
    .single();

  if (error) throw error;

  return {
    id: data.id,
    userId: data.user_id,
    label: data.label,
    addressText: data.address_text,
    isDefault: data.is_default,
  };
},

update: async (addressId: string, payload: Omit<Address, 'id'>) => {
  if (payload.isDefault) {
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', payload.userId)
      .neq('id', addressId);
  }

  const { data, error } = await supabase
    .from('addresses')
    .update({
      label: payload.label,
      address_text: payload.addressText,
      is_default: payload.isDefault,
    })
    .eq('id', addressId)
    .select('*')
    .single();

  if (error) throw error;

  return {
    id: data.id,
    userId: data.user_id,
    label: data.label,
    addressText: data.address_text,
    isDefault: data.is_default,
  };
},

delete: async (addressId: string) => {
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', addressId);

  if (error) throw error;
},

  setDefault: async (addressId: string, userId: string) => {
    // unset all
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId);

    // set one
    await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', addressId);
  },
};
