import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MapPin, BarChart3, Shield, TrendingUp, Users, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { LOCAL_LOGIN_PATH } from "@/lib/authRoutes";
import { useLocation } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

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
                {user?.role === "admin" && user.organizationRole === "dinkes_admin" && (
                  <Link href="/admin">
                    <Button variant="default">Admin Dashboard</Button>
                  </Link>
                )}
                {user?.role !== "admin" && (user?.organizationRole === "facility_admin" || user?.organizationRole === "facility_staff") && (
                  <Link href="/facility">
                    <Button variant="default">Portal Fasilitas</Button>
                  </Link>
                )}
                <Link href="/map">
                  <Button variant="outline">View Map</Button>
                </Link>
              </>
            ) : (
              <Button variant="default" onClick={() => setLocation(LOCAL_LOGIN_PATH)}>Masuk</Button>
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
              <Button size="lg" variant="outline" className="gap-2" onClick={() => setLocation(LOCAL_LOGIN_PATH)}>
                <Shield className="w-5 h-5" />
                Masuk / Daftar
              </Button>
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
              icon: BarChart3,
              title: "Analytics Dashboard",
              description: "Track key metrics including total cases, deaths, affected regions, and weekly trends.",
            },
            {
              icon: Shield,
              title: "Secure Data Management",
              description: "Role-based access control and AES-256-GCM encryption for patient data protection.",
            },
          ].map((feature, idx) => (
            <Card key={idx} className="p-6">
              <feature.icon className="w-10 h-10 text-primary mb-4" />
              <h4 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h4>
              <p className="text-muted-foreground text-sm">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
