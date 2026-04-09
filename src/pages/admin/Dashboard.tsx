import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { productService } from '@/services/productService';
import { orderService } from '@/services/orderService';
import { customerService } from '@/services/customerService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ClipboardList, Users, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const AdminDashboard = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [productList, orderList, customerList] = await Promise.all([
          productService.listAll(),
          orderService.listAll(),
          customerService.listCustomers(),
        ]);

        setProducts(productList);
        setOrders(orderList);
        setCustomers(customerList);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      }
    };

    loadDashboard();
  }, []);

  const activeProducts = products.filter(p => p.isActive);
  const pendingOrders = orders.filter(o => o.status !== 'delivered');
  const deliveredOrders = orders.filter(o => o.status === 'delivered');

  const stats = [
    {
      title: 'Total Products',
      value: products.length,
      icon: <Package className="h-5 w-5" />,
      description: `${activeProducts.length} active`,
      color: 'text-blue-900 bg-blue-100',
    },
    {
      title: 'Total Orders',
      value: orders.length,
      icon: <ClipboardList className="h-5 w-5" />,
      description: `${pendingOrders.length} pending`,
      color: 'text-purple-900 bg-purple-100',
    },
    {
      title: 'Customers',
      value: customers.length,
      icon: <Users className="h-5 w-5" />,
      description: 'Registered customers',
      color: 'text-green-900 bg-green-100',
    },
    {
      title: 'Delivered',
      value: deliveredOrders.length,
      icon: <TrendingUp className="h-5 w-5" />,
      description: 'Completed orders',
      color: 'text-orange-900 bg-orange-100',
    },
  ];

  const recentOrders = orders.slice(0, 5);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your business</p>
        </div>

        {/* Stats Grid */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:mb-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </div>
                  <div className={`h-12 w-12 rounded-lg ${stat.color} flex items-center justify-center`}>
                    {stat.icon}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Order ID
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map(order => (
                    <tr key={order.id} className="border-b border-border last:border-0">
                      <td className="py-3 px-4 text-sm font-medium">#{order.id}</td>
                      <td className="py-3 px-4">
                        <span className="rounded-full bg-accent/15 px-2 py-1 text-xs font-medium text-accent capitalize">
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center py-6 text-muted-foreground">
                        No orders yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 md:hidden">
              {recentOrders.map(order => (
                <div key={order.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Order #{order.id}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {order.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              ))}
              {recentOrders.length === 0 && (
                <div className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
                  No orders yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
