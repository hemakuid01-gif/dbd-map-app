import DashboardLayout from "@/components/DashboardLayout";
import CaseForm from "@/components/admin/CaseForm";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function ReportCasePage() {
  const { user } = useAuth();
  const portalPath = user?.organizationRole === "dinkes_admin" ? "/admin" : "/facility";
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center gap-3">
          <Link href={portalPath} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Report New DBD Case</h1>
            <p className="text-sm text-muted-foreground">Input laporan kasus baru pada satu halaman.</p>
          </div>
        </div>
        <Card className="p-2 md:p-6">
          <CaseForm onSuccess={() => { window.location.href = portalPath; }} />
        </Card>
      </div>
    </DashboardLayout>
  );
}
