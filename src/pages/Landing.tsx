import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Package, ShoppingCart, Users, ClipboardList, ArrowRight, CheckCircle } from 'lucide-react';
import {
  APP_NAME,
  DEVELOPER_EMAIL,
  DEVELOPER_NAME,
  DEVELOPER_PHONE_DISPLAY,
  DEVELOPER_PORTFOLIO_URL,
  DEVELOPER_WHATSAPP_URL,
} from '@/lib/appConfig';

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
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,hsl(214_100%_97%)_0%,hsl(210_100%_99%)_38%,hsl(217_74%_92%)_100%)] text-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,hsl(212_100%_82%/0.42),transparent_32%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,hsl(217_84%_70%/0.22),transparent_30%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_72%,hsl(213_100%_88%/0.46),transparent_28%)]" />
        <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(hsl(217_35%_30%/0.06)_1px,transparent_1px),linear-gradient(90deg,hsl(217_35%_30%/0.06)_1px,transparent_1px)] [background-size:48px_48px]" />
        
        <header className="relative z-10 container flex items-center justify-between py-4">
          <div className="flex items-center gap-3 text-lg font-semibold">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-primary shadow-[0_18px_34px_-20px_hsl(var(--primary))]">
              <Package className="h-5 w-5 text-primary-foreground" />
            </span>
            <span>{APP_NAME}</span>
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
            <div className="mb-5 inline-flex items-center rounded-full border border-primary/10 bg-white/70 px-4 py-1.5 text-sm text-primary shadow-sm backdrop-blur">
              Built for modern internal ordering flows
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl">
              A cleaner way to manage
              <span className="block bg-gradient-primary bg-clip-text text-transparent">
                catalogs, carts, and customer orders
              </span>
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-foreground/72 md:text-xl">
              {APP_NAME} helps small teams handle product selection, customer ordering, and order tracking in one focused experience without the noise of full e-commerce complexity.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link to="/login">
                <Button variant="hero" size="xl">
                  Open Demo
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-foreground/55">
              Demo credentials: Phone 1000000001 (Admin), 1000000002 (Employee), 1000000003 (Customer) • OTP: 111111
              <span className="mt-1 block">Sample data only. It resets every night.</span>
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
      <section className="bg-background py-20 md:py-28">
        <div className="container">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground md:text-4xl">
              Built for the flow teams use every day
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              From catalog management to customer ordering, each screen is designed to reduce friction and keep operations moving.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group rounded-[1.75rem] border border-primary/8 bg-[linear-gradient(180deg,hsl(0_0%_100%)_0%,hsl(210_60%_99%)_100%)] p-6 shadow-[0_18px_50px_-30px_hsl(var(--foreground)/0.24)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_28px_70px_-34px_hsl(var(--primary)/0.24)]"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/8 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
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
      <section className="bg-[linear-gradient(180deg,hsl(210_40%_98%)_0%,hsl(213_45%_96%)_100%)] py-20 md:py-28">
        <div className="container">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="mb-6 text-3xl font-bold text-foreground md:text-4xl">
                Practical by design, polished in daily use
              </h2>
              <p className="mb-8 text-lg text-muted-foreground">
                {APP_NAME} is ideal for businesses that want a fast internal ordering setup with enough structure to stay organized, without turning simple operations into a heavyweight system.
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
              <div className="absolute inset-8 rounded-full bg-primary/8 blur-3xl" />
              <div className="relative flex aspect-square items-center justify-center rounded-[2rem] bg-[linear-gradient(145deg,hsl(0_0%_100%)_0%,hsl(214_100%_97%)_100%)] p-8 shadow-[0_30px_80px_-40px_hsl(var(--primary)/0.28)] ring-1 ring-primary/8">
                <div className="grid w-full max-w-sm grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.18)]">
                    <div className="text-3xl font-bold text-primary">150+</div>
                    <div className="text-sm text-muted-foreground">Orders Today</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.18)]">
                    <div className="text-3xl font-bold text-primary">48</div>
                    <div className="text-sm text-muted-foreground">Products</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.18)]">
                    <div className="text-3xl font-bold text-success">98%</div>
                    <div className="text-sm text-muted-foreground">Delivered</div>
                  </div>
                  <div className="rounded-2xl bg-card p-4 shadow-[0_18px_40px_-24px_hsl(var(--foreground)/0.18)]">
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
      <section className="bg-[linear-gradient(135deg,hsl(217_91%_22%)_0%,hsl(219_72%_27%)_55%,hsl(223_57%_18%)_100%)] py-20 text-primary-foreground md:py-28">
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
        <div className="container space-y-2 text-center text-sm text-muted-foreground">
          <p>Copyright 2026 {APP_NAME}. Designed for streamlined internal operations.</p>
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span>Built by {DEVELOPER_NAME}</span>
            <a className="hover:text-primary" href={DEVELOPER_PORTFOLIO_URL} target="_blank" rel="noreferrer">Portfolio</a>
            <a className="hover:text-primary" href={`mailto:${DEVELOPER_EMAIL}`}>{DEVELOPER_EMAIL}</a>
            <a className="hover:text-primary" href={DEVELOPER_WHATSAPP_URL} target="_blank" rel="noreferrer">{DEVELOPER_PHONE_DISPLAY}</a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
