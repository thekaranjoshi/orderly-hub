import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { mockProducts, mockOrders, mockCustomers } from '@/data/mockData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ClipboardList, Users, TrendingUp } from 'lucide-react';

const AdminDashboard = () => {
  const stats = [
    {
      title: 'Total Products',
      value: mockProducts.length,
      icon: <Package className="h-5 w-5" />,
      description: `${mockProducts.filter(p => p.isActive).length} active`,
      color: 'text-blue-600 bg-blue-100',
    },
    {
      title: 'Total Orders',
      value: mockOrders.length,
      icon: <ClipboardList className="h-5 w-5" />,
      description: `${mockOrders.filter(o => o.status !== 'delivered').length} pending`,
      color: 'text-purple-600 bg-purple-100',
    },
    {
      title: 'Customers',
      value: mockCustomers.length,
      icon: <Users className="h-5 w-5" />,
      description: 'Registered users',
      color: 'text-green-600 bg-green-100',
    },
    {
      title: 'Delivered',
      value: mockOrders.filter(o => o.status === 'delivered').length,
      icon: <TrendingUp className="h-5 w-5" />,
      description: 'Completed orders',
      color: 'text-orange-600 bg-orange-100',
    },
  ];

  const recentOrders = mockOrders.slice(0, 5);

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your business</p>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-6">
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
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Order ID</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-border last:border-0">
                      <td className="py-3 px-4 text-sm font-medium">#{order.id}</td>
                      <td className="py-3 px-4">
                        <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent capitalize">
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
