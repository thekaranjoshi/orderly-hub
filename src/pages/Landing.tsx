import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Package, ShoppingCart, Users, ClipboardList, ArrowRight, CheckCircle } from 'lucide-react';

const Landing = () => {
  const features = [
    {
      icon: <Package className="h-6 w-6" />,
      title: 'Fast Product Control',
      description: 'Add, update, and organize your catalog in minutes with a clean admin workflow.',
    },
    {
      icon: <ShoppingCart className="h-6 w-6" />,
      title: 'Low-Friction Ordering',
      description: 'Customers can browse, add to cart, and place orders without unnecessary steps.',
    },
    {
      icon: <ClipboardList className="h-6 w-6" />,
      title: 'Clear Order Visibility',
      description: 'Track every order from placement to delivery with status updates your team can trust.',
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: 'Focused Role Access',
      description: 'Admin, employee, and customer experiences stay focused on the actions each user actually needs.',
    },
  ];

  const benefits = [
    'Simple ordering without payment clutter',
    'Designed for operational teams and repeat customers',
    'OTP-based sign-in flow',
    'Responsive across phones, tablets, and desktops',
    'Faster order follow-up with clear statuses',
    'Customer and catalog management built in',
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-hero text-primary-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_35%,hsl(192_92%_54%/0.18),transparent_42%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_70%,hsl(217_100%_72%/0.14),transparent_38%)]" />
        <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(hsl(0_0%_100%/0.04)_1px,transparent_1px),linear-gradient(90deg,hsl(0_0%_100%/0.04)_1px,transparent_1px)] [background-size:48px_48px]" />
        
        <header className="relative z-10 container flex items-center justify-between py-4">
          <div className="flex items-center gap-3 text-lg font-semibold">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/10 backdrop-blur">
              <Package className="h-5 w-5 text-accent" />
            </span>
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
          <div className="mx-auto max-w-3xl text-center animate-slide-up">
            <div className="mb-5 inline-flex items-center rounded-full border border-white/15 bg-white/8 px-4 py-1.5 text-sm text-primary-foreground/80 backdrop-blur">
              Built for modern internal ordering flows
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              A cleaner way to manage
              <span className="block text-accent">catalogs, carts, and customer orders</span>
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-primary-foreground/80 md:text-xl">
              OrderFlow helps small teams handle product selection, customer ordering, and order tracking in one focused experience without the noise of full e-commerce complexity.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link to="/login">
                <Button variant="hero" size="xl">
                  Open Demo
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
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground md:text-4xl">
              Built for the flow teams use every day
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              From catalog management to customer ordering, each screen is designed to reduce friction and keep operations moving.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group rounded-2xl border border-border/80 bg-card/90 p-6 shadow-[0_14px_40px_-28px_hsl(var(--foreground)/0.28)] transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[0_28px_60px_-30px_hsl(var(--accent)/0.28)]"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                  {feature.icon}
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">{feature.title}</h3>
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
              <h2 className="mb-6 text-3xl font-bold text-foreground md:text-4xl">
                Practical by design, polished in daily use
              </h2>
              <p className="mb-8 text-lg text-muted-foreground">
                OrderFlow is ideal for businesses that want a fast internal ordering setup with enough structure to stay organized, without turning simple operations into a heavyweight system.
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
              <div className="flex aspect-square items-center justify-center rounded-[2rem] bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 p-8">
                <div className="grid w-full max-w-sm grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.22)]">
                    <div className="text-3xl font-bold text-primary">150+</div>
                    <div className="text-sm text-muted-foreground">Orders Today</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.22)]">
                    <div className="text-3xl font-bold text-accent">48</div>
                    <div className="text-sm text-muted-foreground">Products</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.22)]">
                    <div className="text-3xl font-bold text-success">98%</div>
                    <div className="text-sm text-muted-foreground">Delivered</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.22)]">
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
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">
            Ready to run ordering with less friction?
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-lg text-primary-foreground/80">
            Explore the demo and see how quickly your team can move from product browsing to order completion.
          </p>
          <Link to="/login">
            <Button variant="hero" size="xl">
              Launch Demo
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card border-t border-border">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© 2026 OrderFlow. Designed for streamlined internal operations.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
