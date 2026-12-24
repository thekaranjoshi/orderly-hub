import { supabase } from '@/lib/supabase';
import { Product } from '@/types';

const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_PRODUCT_IMAGES = 5;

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

const mapProduct = (product: any, imageUrls: string[] = []): Product => ({
  id: product.id,
  name: product.name,
  description: product.description ?? '',
  imageUrl: imageUrls[0] || product.image_url || '',
  imageUrls: imageUrls.length ? imageUrls : product.image_url ? [product.image_url] : [],
  isActive: product.is_active,
  createdAt: product.created_at,
});

const attachImages = async (products: any[]) => {
  if (!products.length) return [];

  const { data: images, error } = await supabase
    .from('product_images')
    .select('product_id, image_url, sort_order')
    .in('product_id', products.map((product) => product.id))
    .order('sort_order', { ascending: true });

  if (error) {
    console.warn('Product image gallery is unavailable; falling back to primary product images.', error);
    return products.map((product) => mapProduct(product));
  }

  const imageMap = new Map<string, string[]>();
  (images || []).forEach((image) => {
    const list = imageMap.get(image.product_id) || [];
    list.push(image.image_url);
    imageMap.set(image.product_id, list);
  });

  return products.map((product) => mapProduct(product, imageMap.get(product.id) || []));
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

    return attachImages(data || []);
  },

  listAll: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return attachImages(data || []);
  },

  // CREATE (admin)
  create: async (payload: Pick<Product, 'name' | 'description' | 'imageUrl' | 'imageUrls' | 'isActive'>) => {
    const imageUrls = (payload.imageUrls?.length ? payload.imageUrls : [payload.imageUrl]).filter(Boolean).slice(0, MAX_PRODUCT_IMAGES);

    const { data: product, error } = await supabase.from('products').insert({
      name: payload.name,
      description: payload.description,
      image_url: imageUrls[0] || '',
      is_active: payload.isActive,
    }).select('id').single();

    if (error) throw error;

    if (imageUrls.length) {
      const { error: imagesError } = await supabase.from('product_images').insert(
        imageUrls.map((imageUrl, index) => ({
          product_id: product.id,
          image_url: imageUrl,
          sort_order: index,
        }))
      );

      if (imagesError) throw imagesError;
    }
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

  replaceImages: async (productId: string, imageUrls: string[]) => {
    const normalizedImageUrls = imageUrls.filter(Boolean).slice(0, MAX_PRODUCT_IMAGES);

    const { error: deleteError } = await supabase
      .from('product_images')
      .delete()
      .eq('product_id', productId);

    if (deleteError) throw deleteError;

    if (normalizedImageUrls.length) {
      const { error: insertError } = await supabase.from('product_images').insert(
        normalizedImageUrls.map((imageUrl, index) => ({
          product_id: productId,
          image_url: imageUrl,
          sort_order: index,
        }))
      );

      if (insertError) throw insertError;
    }

    const { error: updateError } = await supabase
      .from('products')
      .update({ image_url: normalizedImageUrls[0] || '' })
      .eq('id', productId);

    if (updateError) throw updateError;
  },

  // UPDATE (admin)
  update: async (
    id: string,
    payload: Partial<Pick<Product, 'name' | 'description' | 'imageUrl' | 'imageUrls' | 'isActive'>>
  ) => {
    const hasImageUpdate = payload.imageUrls !== undefined || payload.imageUrl !== undefined;
    const imageUrls = payload.imageUrls?.length
      ? payload.imageUrls
      : payload.imageUrl
        ? [payload.imageUrl]
        : [];

    const { error } = await supabase
      .from('products')
      .update({
        name: payload.name,
        description: payload.description,
        image_url: hasImageUpdate ? imageUrls[0] || '' : undefined,
        is_active: payload.isActive,
      })
      .eq('id', id);

    if (error) throw error;

    if (hasImageUpdate) {
      await productService.replaceImages(id, imageUrls);
    }
  },

  // DELETE (hard delete)
  remove: async (id: string) => {
    const { data: existingImages, error: fetchError } = await supabase
      .from('product_images')
      .select('image_url')
      .eq('product_id', id);

    if (fetchError) throw fetchError;

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw error;

    await Promise.all((existingImages || []).map((image) => productService.deleteImageByUrl(image.image_url)));
  },
};
