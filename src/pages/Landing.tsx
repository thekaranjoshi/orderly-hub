import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Package, ShoppingCart, Users, ClipboardList, ArrowRight, CheckCircle } from 'lucide-react';

const Landing = () => {
  const features = [
    {
      icon: <Package className="h-6 w-6" />,
      title: 'Product Management',
      description: 'Easily add, edit, and organize your product catalog without pricing complexity.',
    },
    {
      icon: <ShoppingCart className="h-6 w-6" />,
      title: 'Streamlined Orders',
      description: 'Customers can browse and order products with a simple, intuitive interface.',
    },
    {
      icon: <ClipboardList className="h-6 w-6" />,
      title: 'Order Tracking',
      description: 'Track orders from placement to delivery with real-time status updates.',
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: 'Role-Based Access',
      description: 'Admin, employee, and customer views tailored to each user\'s needs.',
    },
  ];

  const benefits = [
    'No pricing or payment complexity',
    'Internal use for small businesses',
    'Simple OTP-based authentication',
    'Mobile-first responsive design',
    'Real-time order status tracking',
    'Customer management built-in',
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-hero text-primary-foreground overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,hsl(199_89%_48%/0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,hsl(199_89%_48%/0.1),transparent_50%)]" />
        
        <header className="relative z-10 container flex items-center justify-between py-4">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <Package className="h-6 w-6 text-accent" />
            <span>OrderFlow</span>
          </div>
          <Link to="/login">
            <Button variant="hero" size="lg">
              Login
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </header>

        <div className="relative z-10 container py-24 md:py-32">
          <div className="max-w-3xl mx-auto text-center animate-slide-up">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Internal Order Management
              <span className="block text-accent">Made Simple for Small Businesses</span>
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
              A streamlined ordering system for small businesses. No pricing, no payments — just efficient order management for your team and customers.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/login">
                <Button variant="hero" size="xl">
                  Get Started
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-primary-foreground/60">
              Demo credentials: Phone 1000000001 (Admin), 1000000002 (Employee), 1000000003 (Customer) • OTP: 111111
            </p>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="hsl(var(--background))"/>
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Built for internal operations, OrderFlow simplifies how your business handles orders.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group p-6 rounded-xl bg-card border border-border hover:border-accent/50 hover:shadow-lg transition-all duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="h-12 w-12 rounded-lg bg-accent/10 text-accent flex items-center justify-center mb-4 group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 md:py-28 bg-muted/50">
        <div className="container">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                Built for Internal Operations
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                OrderFlow is designed for businesses that need a simple way to manage internal orders without the complexity of pricing and payment systems.
              </p>
              <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
                    <span className="text-foreground">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-2xl bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 p-8 flex items-center justify-center">
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                  <div className="bg-card rounded-xl p-4 shadow-lg">
                    <div className="text-3xl font-bold text-primary">150+</div>
                    <div className="text-sm text-muted-foreground">Orders Today</div>
                  </div>
                  <div className="bg-card rounded-xl p-4 shadow-lg">
                    <div className="text-3xl font-bold text-accent">48</div>
                    <div className="text-sm text-muted-foreground">Products</div>
                  </div>
                  <div className="bg-card rounded-xl p-4 shadow-lg">
                    <div className="text-3xl font-bold text-success">98%</div>
                    <div className="text-sm text-muted-foreground">Delivered</div>
                  </div>
                  <div className="bg-card rounded-xl p-4 shadow-lg">
                    <div className="text-3xl font-bold text-warning">12</div>
                    <div className="text-sm text-muted-foreground">In Transit</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-28 bg-gradient-hero text-primary-foreground">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Streamline Your Orders?
          </h2>
          <p className="text-lg text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            Get started today with our simple, no-fuss order management system.
          </p>
          <Link to="/login">
            <Button variant="hero" size="xl">
              Get Started Now
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card border-t border-border">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© 2024 OrderFlow. Built for internal business operations.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
