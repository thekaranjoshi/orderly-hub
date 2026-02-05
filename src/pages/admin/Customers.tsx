import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useEffect, useState } from 'react';
import { customerService } from '@/services/customerService';
import { orderService } from '@/services/orderService';
import { addressService } from '@/services/addressService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, User, Mail, Phone, MapPin, Package } from 'lucide-react';

const AdminCustomers = () => {
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const filteredCustomers = customers.filter(c =>
  c.name.toLowerCase().includes(search.toLowerCase()) ||
  c.phone.includes(search)
);

  const getCustomerAddresses = (userId: string) =>
  addresses.filter(a => a.userId === userId);

  const getCustomerOrderCount = (userId: string) =>
  orders.filter(o => o.userId === userId).length;

  useEffect(() => {
  const loadData = async () => {
    try {
      const [customersData, ordersData] = await Promise.all([
        customerService.listCustomers(),   // only role === 'customer'
        orderService.listAll(),
      ]);

      setCustomers(customersData);
      setOrders(ordersData);

      // load addresses for all customers
      const addressPromises = customersData.map(c =>
        addressService.listByUser(c.id)
      );

      const addressResults = await Promise.all(addressPromises);
      setAddresses(addressResults.flat());

    } catch (err) {
      console.error(err);
    }
  };

  loadData();
}, []);

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Customers</h1>
          <p className="text-muted-foreground">View registered customers</p>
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
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((customer) => {
            const addresses = getCustomerAddresses(customer.id);
            const orderCount = getCustomerOrderCount(customer.id);

            return (
              <Card key={customer.id}>
                <CardHeader>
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
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{customer.phone}</span>
                  </div>
                  {addresses.length > 0 && (
                    <div className="pt-2 border-t border-border">
                      <div className="flex items-center gap-2 text-sm font-medium mb-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        Addresses
                      </div>
                      <div className="space-y-2">
                        {addresses.map((addr) => (
                          <div key={addr.id} className="text-xs text-muted-foreground p-2 rounded bg-muted/50">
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
