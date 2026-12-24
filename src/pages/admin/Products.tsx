import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { productService } from '@/services/productService';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { toast } from 'sonner';
import { optimizeProductImage } from '@/lib/imageUtils';
import { ProductImage } from '@/components/ProductImage';
import { ProductImageCarousel } from '@/components/ProductImageCarousel';
import { ProductGridSkeleton } from '@/components/ProductGridSkeleton';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  return fallback;
};

const AdminProducts = () => {
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    imageUrl: '',
    imageUrls: [] as string[],
    isActive: true,
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [actionProductId, setActionProductId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const {
    data: products = [],
    isLoading: isFetchingProducts,
    isError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: productService.listAll,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (isError) {
      toast.error('Failed to load products');
    }
  }, [isError]);

  const resetForm = () => {
    setFormData({ name: '', description: '', imageUrl: '', imageUrls: [], isActive: true });
    setImageFiles([]);
    setImagePreviewUrls([]);
    setEditingProduct(null);
    setIsDialogOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.description) {
      toast.error('Please fill required fields');
      return;
    }

    setIsSaving(true);

    let uploadedImageUrls: string[] = [];

    try {
      let finalImageUrls = formData.imageUrls.length ? formData.imageUrls : formData.imageUrl ? [formData.imageUrl] : [];

      if (imageFiles.length) {
        const optimizedFiles = await Promise.all(imageFiles.map((file) => optimizeProductImage(file)));
        uploadedImageUrls = await Promise.all(optimizedFiles.map((file) => productService.uploadImage(file)));
        finalImageUrls = uploadedImageUrls;
      }

      if (editingProduct) {
        await productService.update(editingProduct.id, {
          name: formData.name,
          description: formData.description,
          imageUrl: finalImageUrls[0] || '',
          imageUrls: finalImageUrls,
          isActive: formData.isActive,
        });

        if (imageFiles.length) {
          const removedImages = (editingProduct.imageUrls?.length ? editingProduct.imageUrls : [editingProduct.imageUrl])
            .filter((imageUrl) => imageUrl && !finalImageUrls.includes(imageUrl));
          await Promise.all(removedImages.map((imageUrl) => productService.deleteImageByUrl(imageUrl)));
        }

        toast.success('Product updated successfully');
      } else {
        await productService.create({
          name: formData.name,
          description: formData.description,
          imageUrl: finalImageUrls[0] || '',
          imageUrls: finalImageUrls,
          isActive: formData.isActive,
        });
        toast.success('Product added successfully');
      }

      await refetchProducts();
      await queryClient.invalidateQueries({ queryKey: ['products', 'active'] });
      resetForm();
    } catch (error: unknown) {
      if (uploadedImageUrls.length) {
        await Promise.allSettled(uploadedImageUrls.map((imageUrl) => productService.deleteImageByUrl(imageUrl)));
      }

      const message = getErrorMessage(error, 'Failed to save product');
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      imageUrls: product.imageUrls || (product.imageUrl ? [product.imageUrl] : []),
      isActive: product.isActive,
    });
    setImageFiles([]);
    setImagePreviewUrls(product.imageUrls?.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : []);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    setActionProductId(id);
    try {
      await productService.remove(id);
      await refetchProducts();
      await queryClient.invalidateQueries({ queryKey: ['products', 'active'] });
      toast.success('Product deleted');
    } catch {
      toast.error('Failed to delete product');
    } finally {
      setActionProductId(null);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    setActionProductId(id);
    try {
      await productService.update(id, { isActive });
      await refetchProducts();
      await queryClient.invalidateQueries({ queryKey: ['products', 'active'] });
      toast.success(isActive ? 'Product activated' : 'Product deactivated');
    } catch {
      toast.error('Failed to update product status');
    } finally {
      setActionProductId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">Products</h1>
            <p className="text-muted-foreground">Manage your product catalog</p>
          </div>

          <Dialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              if (!open) {
                resetForm();
              }
              setIsDialogOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
                <DialogDescription>
                  {editingProduct ? 'Update product details' : 'Add a new product to your catalog'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter product name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter product description"
                    rows={3}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imageFile">Product Images</Label>
                  <Input
                    id="imageFile"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);

                      if (!files.length) {
                        setImageFiles([]);
                        setImagePreviewUrls(formData.imageUrls.length ? formData.imageUrls : formData.imageUrl ? [formData.imageUrl] : []);
                        return;
                      }

                      if (files.length > 5) {
                        toast.error('You can upload up to 5 product images');
                        e.currentTarget.value = '';
                        return;
                      }

                      const oversizedFile = files.find((file) => file.size > 1024 * 1024);
                      if (oversizedFile) {
                        toast.error('Each product image must be 1 MB or smaller');
                        e.currentTarget.value = '';
                        return;
                      }

                      setImageFiles(files);
                      setImagePreviewUrls(files.map((file) => URL.createObjectURL(file)));
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Up to 5 images. Max size: 1 MB each. Images are optimized before upload.
                  </p>
                  {imagePreviewUrls.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {imagePreviewUrls.map((imageUrl, index) => (
                        <ProductImage
                          key={`${imageUrl}-${index}`}
                          src={imageUrl}
                          alt={`Preview ${index + 1}`}
                          className="aspect-square rounded border border-border"
                          imageClassName="h-full w-full object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="isActive">Active</Label>
                  <Switch
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                </div>
                <div className="flex flex-col gap-2 pt-4 sm:flex-row">
                  <Button type="submit" className="flex-1" disabled={isSaving}>
                    {isSaving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Add Product'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={resetForm}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative mb-6 w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {isFetchingProducts ? (
          <ProductGridSkeleton />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6">
            {filteredProducts.map((product) => (
              <Card key={product.id} className={`overflow-hidden border-border/80 shadow-sm ${!product.isActive ? 'opacity-70' : ''}`}>
                <div className="relative aspect-[4/3] overflow-hidden bg-muted sm:aspect-square">
                  <ProductImageCarousel
                    imageUrls={product.imageUrls}
                    fallbackUrl={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full"
                    imageClassName="transition-transform duration-300 group-hover:scale-105"
                  />
                  <Badge
                    variant={product.isActive ? 'default' : 'secondary'}
                    className="absolute right-2 top-2"
                  >
                    {product.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <CardContent className="p-4 sm:p-5">
                  <h3 className="line-clamp-2 min-h-[3rem] text-base font-semibold leading-6 text-foreground">
                    {product.name}
                  </h3>
                  <p className="mb-4 mt-2 min-h-[2.5rem] line-clamp-2 text-sm text-muted-foreground">
                    {product.description}
                  </p>
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-center"
                        disabled={actionProductId === product.id}
                        onClick={() => handleEdit(product)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-center"
                        disabled={actionProductId === product.id}
                        onClick={() => handleToggleActive(product.id, !product.isActive)}
                      >
                        <Package className="h-3.5 w-3.5" />
                        {product.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive"
                      disabled={actionProductId === product.id}
                      onClick={() => handleDelete(product.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {actionProductId === product.id ? 'Deleting...' : 'Delete Product'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!isFetchingProducts && filteredProducts.length === 0 && (
          <div className="py-12 text-center">
            <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No products found</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminProducts;
