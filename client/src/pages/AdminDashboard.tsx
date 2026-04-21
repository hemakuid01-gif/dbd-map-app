import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, BarChart3, Table2 } from "lucide-react";
import CaseForm from "@/components/admin/CaseForm";
import CaseTable from "@/components/admin/CaseTable";
import DashboardStats from "@/components/admin/DashboardStats";
import TrendChart from "@/components/admin/TrendChart";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [showForm, setShowForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleCaseCreated = () => {
    setShowForm(false);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">DBD Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage and monitor DBD case data</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="gap-2">
            <Plus className="w-4 h-4" />
            Report New Case
          </Button>
        </div>

        {showForm && (
          <Card className="p-6 bg-blue-50 dark:bg-blue-950">
            <CaseForm onSuccess={handleCaseCreated} />
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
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
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <DashboardStats />
            <TrendChart />
          </TabsContent>

          <TabsContent value="data" className="space-y-6">
            <CaseTable refreshTrigger={refreshTrigger} />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Advanced Analytics</h3>
              <p className="text-muted-foreground">Analytics features coming soon...</p>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
