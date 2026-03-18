import { supabase } from '@/lib/supabase';
import { Product } from '@/types';

const PRODUCT_IMAGE_BUCKET = 'product-images';

const isStorageUrl = (url?: string | null) =>
  Boolean(url && url.includes(`/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`));

const getStoragePathFromUrl = (url?: string | null) => {
  if (!isStorageUrl(url)) {
    return null;
  }

  const marker = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;
  const [, rawPath = ''] = url!.split(marker);
  return rawPath ? decodeURIComponent(rawPath.split('?')[0]) : null;
};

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

  uploadImage: async (file: File) => {
    const fileExt = file.name.split('.').pop() || 'webp';
    const filePath = `products/${crypto.randomUUID()}.${fileExt}`;

    const { error } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .getPublicUrl(filePath);

    return data.publicUrl;
  },

  deleteImageByUrl: async (url?: string | null) => {
    const storagePath = getStoragePathFromUrl(url);

    if (!storagePath) {
      return;
    }

    const { error } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .remove([storagePath]);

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

  // DELETE (hard delete)
  remove: async (id: string) => {
    const { data: existing, error: fetchError } = await supabase
      .from('products')
      .select('image_url')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) throw fetchError;

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw error;

    await productService.deleteImageByUrl(existing?.image_url);
  },
};
