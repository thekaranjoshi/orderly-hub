import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useEffect } from 'react';
import { productService } from '@/services/productService';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    imageUrl: '',
    isActive: true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');

  const fileToDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
  productService
    .listAll()
    .then(setProducts)
    .catch(() => toast.error('Failed to load products'));
}, []);

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!formData.name || !formData.description) {
    toast.error('Please fill required fields');
    return;
  }

  try {
    const finalImageUrl = imageFile
      ? await fileToDataUrl(imageFile)
      : formData.imageUrl;

    if (editingProduct) {
      await productService.update(editingProduct.id, {
        name: formData.name,
        description: formData.description,
        imageUrl: finalImageUrl,
        isActive: formData.isActive,
      });
      toast.success('Product updated successfully');
    } else {
      await productService.create({
        name: formData.name,
        description: formData.description,
        imageUrl: finalImageUrl,
        isActive: formData.isActive,
      });
      toast.success('Product added successfully');
    }

    const updated = await productService.listAll();
    setProducts(updated);
    resetForm();

  } catch {
    toast.error('Failed to save product');
  }
};

  const resetForm = () => {
    setFormData({ name: '', description: '', imageUrl: '', isActive: true });
    setImageFile(null);
    setImagePreviewUrl('');
    setEditingProduct(null);
    setIsDialogOpen(false);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
    });
    setImageFile(null);
    setImagePreviewUrl(product.imageUrl || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
  await productService.remove(id);
  setProducts(await productService.listAll());
  toast.success('Product deleted');
};

  const handleToggleActive = async (id: string, isActive: boolean) => {
  await productService.update(id, { isActive });
  setProducts(await productService.listAll());
  toast.success(isActive ? 'Product activated' : 'Product deactivated');
};

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Products</h1>
            <p className="text-muted-foreground">Manage your product catalog</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            if (!open) resetForm();
            setIsDialogOpen(open);
          }}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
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
                  <Label htmlFor="imageFile">Product Image</Label>
                  <Input
                    id="imageFile"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setImageFile(file);

                      if (!file) {
                        setImagePreviewUrl(formData.imageUrl || '');
                        return;
                      }

                      const objectUrl = URL.createObjectURL(file);
                      setImagePreviewUrl(objectUrl);
                    }}
                  />
                  {imagePreviewUrl && (
                    <div className="w-24 h-24 rounded border border-border overflow-hidden bg-muted">
                      <img
                        src={imagePreviewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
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
                  <Button type="submit" className="flex-1">
                    {editingProduct ? 'Save Changes' : 'Add Product'}
                  </Button>
                  <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6">
          {filteredProducts.map((product) => (
            <Card key={product.id} className={!product.isActive ? 'opacity-60' : ''}>
              <div className="aspect-square relative overflow-hidden bg-muted">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <Badge
                  variant={product.isActive ? 'default' : 'secondary'}
                  className="absolute top-2 right-2"
                >
                  {product.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <CardContent className="p-4 sm:p-5">
                <h3 className="font-semibold text-foreground truncate">{product.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1 mb-4">
                  {product.description}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:flex-1"
                    onClick={() => handleEdit(product)}
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => handleToggleActive(product.id, !product.isActive)}
                  >
                    {product.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive sm:w-auto"
                    onClick={() => handleDelete(product.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No products found</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminProducts;
