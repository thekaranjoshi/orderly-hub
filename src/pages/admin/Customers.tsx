import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useEffect, useState } from 'react';
import { customerService } from '@/services/customerService';
import { orderService } from '@/services/orderService';
import { addressService } from '@/services/addressService';
import { Address, CustomerSummary, Order } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';
import { Search, User, Phone, MapPin, Package, Plus, Pencil } from 'lucide-react';
import { toast } from 'sonner';

interface CustomerFormState {
  id?: string;
  name: string;
  phone: string;
  addressLabel: string;
  addressText: string;
  addressId?: string;
}

const EMPTY_CUSTOMER_FORM: CustomerFormState = {
  name: '',
  phone: '',
  addressLabel: 'Primary',
  addressText: '',
};

const AdminCustomers = () => {
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [newCustomer, setNewCustomer] = useState<CustomerFormState>(EMPTY_CUSTOMER_FORM);
  const [editingCustomer, setEditingCustomer] = useState<CustomerFormState>(EMPTY_CUSTOMER_FORM);

  const filteredCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(search.toLowerCase()) ||
    customer.phone.includes(search)
  );

  const getCustomerAddresses = (userId: string) =>
    addresses.filter((address) => address.userId === userId);

  const getCustomerOrderCount = (userId: string) =>
    orders.filter((order) => order.userId === userId).length;

  const loadData = async () => {
    try {
      const [customersData, ordersData] = await Promise.all([
        customerService.listCustomers(),
        orderService.listAll(),
      ]);

      setCustomers(customersData);
      setOrders(ordersData as Order[]);

      if (ADDRESS_REQUIRED) {
        const addressResults = await Promise.all(
          customersData.map((customer) => addressService.listByUser(customer.id))
        );
        setAddresses(addressResults.flat());
      } else {
        setAddresses([]);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load customer data');
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const resetNewCustomer = () => {
    setNewCustomer(EMPTY_CUSTOMER_FORM);
    setAddDialogOpen(false);
  };

  const handleAddCustomer = async () => {
    const name = newCustomer.name.trim();
    const phone = newCustomer.phone.trim();
    const addressLabel = newCustomer.addressLabel.trim() || 'Primary';
    const addressText = newCustomer.addressText.trim();

    if (!name || !phone || (ADDRESS_REQUIRED && !addressText)) {
      toast.error(ADDRESS_REQUIRED ? 'Please fill name, phone, and address' : 'Please fill name and phone');
      return;
    }

    setIsSaving(true);

    try {
      const createdCustomer = await customerService.createCustomer({ name, phone });

      if (ADDRESS_REQUIRED) {
        await addressService.create({
          userId: createdCustomer.id,
          label: addressLabel,
          addressText,
          isDefault: true,
        });
      }

      await loadData();
      resetNewCustomer();
      toast.success('Customer added successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to add customer');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditDialog = (customer: CustomerSummary) => {
    const customerAddresses = getCustomerAddresses(customer.id);
    const primaryAddress = customerAddresses.find((address) => address.isDefault) || customerAddresses[0];

    setEditingCustomer({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      addressId: primaryAddress?.id,
      addressLabel: primaryAddress?.label || 'Primary',
      addressText: primaryAddress?.addressText || '',
    });
    setEditDialogOpen(true);
  };

  const handleUpdateCustomer = async () => {
    if (!editingCustomer.id) {
      return;
    }

    const name = editingCustomer.name.trim();
    const phone = editingCustomer.phone.trim();
    const addressLabel = editingCustomer.addressLabel.trim() || 'Primary';
    const addressText = editingCustomer.addressText.trim();

    if (!name || !phone || (ADDRESS_REQUIRED && !addressText)) {
      toast.error(ADDRESS_REQUIRED ? 'Please fill name, phone, and address' : 'Please fill name and phone');
      return;
    }

    setIsUpdating(true);

    try {
      await customerService.updateCustomer({
        id: editingCustomer.id,
        name,
        phone,
      });

      if (ADDRESS_REQUIRED) {
        if (editingCustomer.addressId) {
          await addressService.update(editingCustomer.addressId, {
            userId: editingCustomer.id,
            label: addressLabel,
            addressText,
            isDefault: true,
          });
        } else {
          await addressService.create({
            userId: editingCustomer.id,
            label: addressLabel,
            addressText,
            isDefault: true,
          });
        }
      }

      await loadData();
      setEditDialogOpen(false);
      toast.success('Customer updated successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update customer');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">Customers</h1>
            <p className="text-muted-foreground">View and manage registered customers</p>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Customer</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="customer-name">Customer Name</Label>
                  <Input
                    id="customer-name"
                    value={newCustomer.name}
                    onChange={(e) => setNewCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter customer name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customer-phone">Phone</Label>
                  <Input
                    id="customer-phone"
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '') }))}
                    placeholder="Enter phone number"
                  />
                </div>
                {ADDRESS_REQUIRED && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="customer-address-label">Address Label</Label>
                      <Input
                        id="customer-address-label"
                        value={newCustomer.addressLabel}
                        onChange={(e) => setNewCustomer((prev) => ({ ...prev, addressLabel: e.target.value }))}
                        placeholder="e.g. Home"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customer-address">Address</Label>
                      <Textarea
                        id="customer-address"
                        value={newCustomer.addressText}
                        onChange={(e) => setNewCustomer((prev) => ({ ...prev, addressText: e.target.value }))}
                        placeholder="Enter full address"
                        rows={3}
                      />
                    </div>
                  </>
                )}
                <Button className="w-full" onClick={handleAddCustomer} disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Customer'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Customer</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-customer-name">Customer Name</Label>
                <Input
                  id="edit-customer-name"
                  value={editingCustomer.name}
                  onChange={(e) => setEditingCustomer((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-customer-phone">Phone</Label>
                <Input
                  id="edit-customer-phone"
                  value={editingCustomer.phone}
                  onChange={(e) => setEditingCustomer((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '') }))}
                />
              </div>
              {ADDRESS_REQUIRED && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="edit-customer-address-label">Address Label</Label>
                    <Input
                      id="edit-customer-address-label"
                      value={editingCustomer.addressLabel}
                      onChange={(e) => setEditingCustomer((prev) => ({ ...prev, addressLabel: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-customer-address">Address</Label>
                    <Textarea
                      id="edit-customer-address"
                      value={editingCustomer.addressText}
                      onChange={(e) => setEditingCustomer((prev) => ({ ...prev, addressText: e.target.value }))}
                      rows={3}
                    />
                  </div>
                </>
              )}
              <Button className="w-full" onClick={handleUpdateCustomer} disabled={isUpdating}>
                {isUpdating ? 'Updating...' : 'Update Customer'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="relative mb-6 w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 lg:gap-6">
          {filteredCustomers.map((customer) => {
            const customerAddresses = getCustomerAddresses(customer.id);
            const orderCount = getCustomerOrderCount(customer.id);

            return (
              <Card key={customer.id} className="border-border/80 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                        {customer.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="truncate text-base">{customer.name}</CardTitle>
                        <Badge variant="secondary" className="mt-1">
                          <Package className="mr-1 h-3 w-3" />
                          {orderCount} {orderCount === 1 ? 'order' : 'orders'}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="outline" size="icon" className="shrink-0" onClick={() => openEditDialog(customer)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="break-all text-muted-foreground">{customer.phone}</span>
                    </div>
                  </div>
                  {ADDRESS_REQUIRED && customerAddresses.length > 0 && (
                    <div className="border-t border-border pt-2">
                      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        Addresses
                      </div>
                      <div className="space-y-2">
                        {customerAddresses.map((address) => (
                          <div key={address.id} className="rounded bg-muted/50 p-2 text-xs text-muted-foreground">
                            <span className="font-medium">{address.label}:</span> {address.addressText}
                            {address.isDefault && (
                              <Badge variant="outline" className="ml-2 mt-2 inline-flex text-[10px] sm:mt-0">Default</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredCustomers.length === 0 && (
          <div className="py-12 text-center">
            <User className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">No customers found</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminCustomers;
