import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, BarChart3, Table2, Brain } from "lucide-react";
import CaseForm from "@/components/admin/CaseForm";
import CaseTable from "@/components/admin/CaseTable";
import DashboardStats from "@/components/admin/DashboardStats";
import TrendChart from "@/components/admin/TrendChart";
import PredictionAnalytics from "@/components/admin/PredictionAnalytics";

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
          <TabsList className="grid w-full grid-cols-4">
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
              Trends
            </TabsTrigger>
            <TabsTrigger value="prediction" className="gap-2">
              <Brain className="w-4 h-4" />
              Prediction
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
            <TrendChart />
          </TabsContent>

          <TabsContent value="prediction" className="space-y-6">
            <PredictionAnalytics />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
