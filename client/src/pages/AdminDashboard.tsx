import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Table2, Brain, RotateCcw, ArrowRight, ClipboardPlus, ShieldCheck, Activity, CircleAlert, MapPinned, UsersRound } from "lucide-react";
import CaseTable from "@/components/admin/CaseTable";
import DashboardStats from "@/components/admin/DashboardStats";
import TrendChart from "@/components/admin/TrendChart";
import PredictionAnalytics from "@/components/admin/PredictionAnalytics";
import PatientRecap from "@/components/admin/PatientRecap";
import MonthlyResponsePriority from "@/components/admin/MonthlyResponsePriority";
import LoginSecurityAlert from "@/components/admin/LoginSecurityAlert";
import { ResetDataModal } from "@/components/admin/ResetDataModal";
import DinkesAdminPanel from "@/components/admin/DinkesAdminPanel";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showResetModal, setShowResetModal] = useState(false);
  const { user } = useAuth();
  const isDinkesAdmin = user?.role === "admin" && user.organizationRole === "dinkes_admin";
  const statsQuery = trpc.cases.stats.useQuery(undefined, { enabled: isDinkesAdmin, refetchInterval: 30000, refetchIntervalInBackground: false });
  const pendingQuery = trpc.auth.getPendingUsers.useQuery(undefined, { enabled: isDinkesAdmin, refetchInterval: 30000, refetchIntervalInBackground: false });
  const pendingStaffQuery = trpc.auth.pendingFacilityStaffCount.useQuery(undefined, { enabled: isDinkesAdmin, refetchInterval: 30000, refetchIntervalInBackground: false });
  const stats = statsQuery.data;
  const pendingCount = pendingQuery.data?.length ?? 0;
  const pendingStaffCount = pendingStaffQuery.data ?? 0;
  const isPrimaryAdmin = isDinkesAdmin && Boolean(user?.isPrimaryAdmin);

  if (!isDinkesAdmin) {
    return (
      <DashboardLayout>
        <Card className="p-8">
          <h1 className="text-2xl font-bold">Akses Ditolak</h1>
          <p className="mt-2 text-muted-foreground">Dashboard ini hanya tersedia untuk akun Admin Dinkes.</p>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><Activity className="h-4 w-4" /> Pusat Kendali Surveilans</p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Selamat datang, {user?.name || "Admin Dinkes"}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Pantau situasi DBD Jepara, lakukan pelaporan kasus, dan tindak lanjuti pendaftaran fasilitas kesehatan dari satu dashboard.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Pasien tercatat</p><p className="mt-1 text-2xl font-bold">{Number(stats?.totalCases || 0).toLocaleString("id-ID")}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Wilayah terdampak</p><p className="mt-1 text-2xl font-bold">{Number(stats?.affectedRegencies || 0)}</p></div>
              <Link href="/admin/approvals" className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 transition-colors hover:bg-amber-300/20"><p className="text-xs text-amber-100">Akun menunggu</p><p className="mt-1 flex items-center gap-1 text-2xl font-bold"><ShieldCheck className="h-5 w-5" />{pendingCount}</p></Link>
              <div className="rounded-xl border border-violet-300/20 bg-violet-300/10 px-4 py-3"><p className="text-xs text-violet-100">Petugas menunggu</p><p className="mt-1 flex items-center gap-1 text-2xl font-bold"><span>{pendingStaffCount}</span><span className="rounded-full bg-violet-200/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-100">baru</span></p><p className="mt-1 text-[10px] text-violet-100/80">Menunggu Admin Utama</p></div>
            </div>
          </div>
        </section>

        <LoginSecurityAlert />

        <section className="grid gap-4 md:grid-cols-3">
          <Link href="/admin/report" className="group rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-500/40 hover:shadow-md">
            <ClipboardPlus className="mb-4 h-7 w-7 text-teal-600" />
            <h2 className="font-semibold">Catat Pasien Baru</h2><p className="mt-1 text-sm text-muted-foreground">Satu laporan untuk satu pasien, fasilitas, dan lokasi.</p><span className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600">Buka form <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
          <Link href="/admin/approvals" className="group rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-500/40 hover:shadow-md">
            <ShieldCheck className="mb-4 h-7 w-7 text-amber-600" />
            <h2 className="font-semibold">Persetujuan Akun</h2><p className="mt-1 text-sm text-muted-foreground">Tinjau {pendingCount} permohonan akun fasilitas kesehatan.</p><span className="mt-4 flex items-center gap-1 text-sm font-medium text-amber-600">Tinjau permintaan <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
          <button onClick={() => setActiveTab("analytics")} className="group rounded-xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-md">
            <MapPinned className="mb-4 h-7 w-7 text-blue-600" />
            <h2 className="font-semibold">Analisis Tren</h2><p className="mt-1 text-sm text-muted-foreground">Evaluasi perubahan kasus dan risiko wilayah secara berkala.</p><span className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600">Buka analitik <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </button>
        </section>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-foreground">Operasional Surveilans</h2>
            <p className="mt-1 text-sm text-muted-foreground">Data aktif diperbarui otomatis selama dashboard terbuka.</p>
          </div>
          {isPrimaryAdmin ? <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => setShowResetModal(true)}
              variant="outline"
              className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Data
            </Button>
          </div> : null}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className={`grid w-full ${isPrimaryAdmin ? "grid-cols-5" : "grid-cols-4"}`}>
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-2">
              <Table2 className="w-4 h-4" />
              Data Management
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              Tren & Rekap
            </TabsTrigger>
            <TabsTrigger value="prediction" className="gap-2">
              <Brain className="w-4 h-4" />
              Prediction
            </TabsTrigger>
            {isPrimaryAdmin ? <TabsTrigger value="dinkes-admins" className="gap-2"><UsersRound className="h-4 w-4" /> Admin Dinkes</TabsTrigger> : null}
          </TabsList>

          <TabsContent value="overview" className="space-y-6" key={`overview-${refreshTrigger}`}>
            <DashboardStats refreshTrigger={refreshTrigger} key={`stats-${refreshTrigger}`} />
            <MonthlyResponsePriority />
            <TrendChart refreshTrigger={refreshTrigger} key={`trend-${refreshTrigger}`} />
          </TabsContent>

          <TabsContent value="data" className="space-y-6">
            <CaseTable refreshTrigger={refreshTrigger} />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6" key={`analytics-${refreshTrigger}`}>
            <PatientRecap />
            <TrendChart refreshTrigger={refreshTrigger} key={`trend-analytics-${refreshTrigger}`} />
          </TabsContent>

          <TabsContent value="prediction" className="space-y-6" key={`prediction-${refreshTrigger}`}>
            <PredictionAnalytics refreshTrigger={refreshTrigger} key={`prediction-${refreshTrigger}`} />
          </TabsContent>

          {isPrimaryAdmin ? <TabsContent value="dinkes-admins" className="space-y-6"><DinkesAdminPanel /></TabsContent> : null}
        </Tabs>

        <ResetDataModal
          open={showResetModal}
          onOpenChange={setShowResetModal}
          onResetSuccess={() => setRefreshTrigger((prev) => prev + 1)}
        />
      </div>
    </DashboardLayout>
  );
}
