import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MapPin, BarChart3, Shield, TrendingUp, Users, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="border-b border-border bg-card shadow-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">DBD Surveillance</h1>
          </div>
          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
                {user?.role === "admin" && (
                  <Link href="/admin">
                    <Button variant="default">Admin Dashboard</Button>
                  </Link>
                )}
                <Link href="/map">
                  <Button variant="outline">View Map</Button>
                </Link>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button variant="default">Sign In</Button>
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container py-20">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-foreground mb-6">
            DBD Jepara Surveillance System
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            Monitor and track Dengue Hemorrhagic Fever cases in Kabupaten Jepara with interactive maps, 
            real-time data, and comprehensive analytics across all 13 kecamatan.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/map">
              <Button size="lg" className="gap-2">
                <MapPin className="w-5 h-5" />
                View Live Map
              </Button>
            </Link>
            {!isAuthenticated && (
              <a href={getLoginUrl()}>
                <Button size="lg" variant="outline" className="gap-2">
                  <Shield className="w-5 h-5" />
                  Admin Access
                </Button>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container py-16">
        <h3 className="text-3xl font-bold text-foreground text-center mb-12">Key Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: MapPin,
              title: "Interactive Map",
              description: "Visualize DBD case distribution across all 13 kecamatan in Jepara with real-time markers and heatmap.",
            },
            {
              icon: TrendingUp,
              title: "Heatmap Visualization",
              description: "Identify high-risk zones with density-based heatmap overlays showing case concentration.",
            },
            {
              icon: BarChart3,
              title: "Analytics Dashboard",
              description: "Track key metrics including total cases, deaths, affected regions, and weekly trends.",
            },
            {
              icon: Users,
              title: "Data Management",
              description: "Admin users can input, edit, and verify DBD case data for Jepara kecamatan with role-based access.",
            },
            {
              icon: AlertTriangle,
              title: "Severity Levels",
              description: "Filter and monitor cases by severity level: Low, Medium, High, and Critical.",
            },
            {
              icon: Shield,
              title: "Secure Access",
              description: "Role-based authentication ensures data integrity and appropriate access levels.",
            },
          ].map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card key={index} className="card-elegant p-6">
                <Icon className="w-12 h-12 text-primary mb-4" />
                <h4 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h4>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Statistics Section */}
      <section className="container py-16">
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg p-12 text-center">
          <h3 className="text-3xl font-bold text-foreground mb-8">Real-time Surveillance</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="text-4xl font-bold text-primary mb-2">1</div>
              <p className="text-muted-foreground">Kabupaten (Jepara)</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">13</div>
              <p className="text-muted-foreground">Kecamatan Covered</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">24/7</div>
              <p className="text-muted-foreground">Real-time Updates</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-16 text-center">
        <h3 className="text-3xl font-bold text-foreground mb-6">Get Started Today</h3>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
          Access the comprehensive DBD surveillance map for Kabupaten Jepara to monitor disease spread in real-time. 
          Sign in to unlock admin features for data management and reporting across all 13 kecamatan.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/map">
            <Button size="lg" className="gap-2">
              <MapPin className="w-5 h-5" />
              View Map Now
            </Button>
          </Link>
          {!isAuthenticated && (
            <a href={getLoginUrl()}>
              <Button size="lg" variant="outline">
                Sign In
              </Button>
            </a>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-20">
        <div className="container py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-foreground mb-4">About</h4>
              <p className="text-sm text-muted-foreground">
                DBD Jepara Surveillance System provides real-time monitoring of Dengue cases across Kabupaten Jepara.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Features</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Interactive Map</a></li>
                <li><a href="#" className="hover:text-foreground transition">Analytics</a></li>
                <li><a href="#" className="hover:text-foreground transition">Data Export</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition">FAQ</a></li>
                <li><a href="#" className="hover:text-foreground transition">Support</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition">Privacy</a></li>
                <li><a href="#" className="hover:text-foreground transition">Terms</a></li>
                <li><a href="#" className="hover:text-foreground transition">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2026 DBD Surveillance System. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
