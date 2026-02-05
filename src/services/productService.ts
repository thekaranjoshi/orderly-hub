import { supabase } from '@/lib/supabase';
import { Product } from '@/types';

export const productService = {
  // READ (all users)
  listActive: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description ?? '',
      imageUrl: p.image_url,
      isActive: p.is_active,
      createdAt: p.created_at,
    }));
  },

  listAll: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description ?? '',
      imageUrl: p.image_url,
      isActive: p.is_active,
      createdAt: p.created_at,
    }));
  },

  // CREATE (admin)
  create: async (payload: Pick<Product, 'name' | 'description' | 'imageUrl' | 'isActive'>) => {
    const { error } = await supabase.from('products').insert({
      name: payload.name,
      description: payload.description,
      image_url: payload.imageUrl,
      is_active: payload.isActive,
    });

    if (error) throw error;
  },

  // UPDATE (admin)
  update: async (
    id: string,
    payload: Partial<Pick<Product, 'name' | 'description' | 'imageUrl' | 'isActive'>>
  ) => {
    const { error } = await supabase
      .from('products')
      .update({
        name: payload.name,
        description: payload.description,
        image_url: payload.imageUrl,
        is_active: payload.isActive,
      })
      .eq('id', id);

    if (error) throw error;
  },

  // DELETE (soft delete)
  remove: async (id: string) => {
    const { error } = await supabase
      .from('products')
      .update({ is_active: false })
      .eq('id', id);

    if (error) throw error;
  },
};
