import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useEffect, useState } from 'react';
import { customerService } from '@/services/customerService';
import { orderService } from '@/services/orderService';
import { addressService } from '@/services/addressService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';
import { Search, User, Phone, MapPin, Package, Plus } from 'lucide-react';
import { toast } from 'sonner';

const AdminCustomers = () => {
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    addressLabel: 'Primary',
    addressText: '',
  });

  const filteredCustomers = customers.filter(c =>
  c.name.toLowerCase().includes(search.toLowerCase()) ||
  c.phone.includes(search)
);

  const getCustomerAddresses = (userId: string) =>
  addresses.filter(a => a.userId === userId);

  const getCustomerOrderCount = (userId: string) =>
  orders.filter(o => o.userId === userId).length;

  const loadData = async () => {
    try {
      const [customersData, ordersData] = await Promise.all([
        customerService.listCustomers(),   // only role === 'customer'
        orderService.listAll(),
      ]);

      setCustomers(customersData);
      setOrders(ordersData);

      // load addresses for all customers
      if (ADDRESS_REQUIRED) {
        const addressPromises = customersData.map(c =>
          addressService.listByUser(c.id)
        );

        const addressResults = await Promise.all(addressPromises);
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
  loadData();
}, []);

  const handleAddCustomer = async () => {
    const name = newCustomer.name.trim();
    const phone = newCustomer.phone.trim();
    const addressLabel = newCustomer.addressLabel.trim() || 'Primary';
    const addressText = newCustomer.addressText.trim();

    if (!name || !phone || (ADDRESS_REQUIRED && !addressText)) {
      toast.error(ADDRESS_REQUIRED ? 'Please fill name, phone, and address' : 'Please fill name and phone');
      return;
    }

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
      setNewCustomer({
        name: '',
        phone: '',
        addressLabel: 'Primary',
        addressText: '',
      });
      setAddDialogOpen(false);
      toast.success('Customer added successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to add customer');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Customers</h1>
            <p className="text-muted-foreground">View registered customers</p>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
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
                    onChange={(e) => setNewCustomer((prev) => ({ ...prev, phone: e.target.value }))}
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
                      <Input
                        id="customer-address"
                        value={newCustomer.addressText}
                        onChange={(e) => setNewCustomer((prev) => ({ ...prev, addressText: e.target.value }))}
                        placeholder="Enter full address"
                      />
                    </div>
                  </>
                )}
                <Button className="w-full" onClick={handleAddCustomer}>
                  Save Customer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Customers Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {filteredCustomers.map((customer) => {
            const addresses = getCustomerAddresses(customer.id);
            const orderCount = getCustomerOrderCount(customer.id);

            return (
              <Card key={customer.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold">
                      {customer.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate">{customer.name}</CardTitle>
                      <Badge variant="secondary" className="mt-1">
                        <Package className="h-3 w-3 mr-1" />
                        {orderCount} orders
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground break-all">{customer.phone}</span>
                    </div>
                  </div>
                  {ADDRESS_REQUIRED && addresses.length > 0 && (
                    <div className="pt-2 border-t border-border">
                      <div className="flex items-center gap-2 text-sm font-medium mb-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        Addresses
                      </div>
                      <div className="space-y-2">
                        {addresses.map((addr) => (
                          <div key={addr.id} className="rounded bg-muted/50 p-2 text-xs text-muted-foreground">
                            <span className="font-medium">{addr.label}:</span> {addr.addressText}
                            {addr.isDefault && (
                              <Badge variant="outline" className="ml-2 text-[10px]">Default</Badge>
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
          <div className="text-center py-12">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No customers found</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminCustomers;
