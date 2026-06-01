import React from "react";
import { trpc } from "@/lib/trpc";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";

interface TrendChartProps {
  refreshTrigger?: number;
}

export default function TrendChart({ refreshTrigger = 0 }: TrendChartProps) {
  const utils = trpc.useUtils();
  const { data: trendData, isLoading } = trpc.cases.weeklyTrend.useQuery();

  // Invalidate and refetch when refreshTrigger changes
  React.useEffect(() => {
    if (refreshTrigger > 0) {
      utils.cases.weeklyTrend.invalidate();
    }
  }, [refreshTrigger, utils]);

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
        </div>
      </Card>
    );
  }

  if (!trendData || trendData.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Weekly Trend</h3>
        <p className="text-muted-foreground text-center py-8">No trend data available</p>
      </Card>
    );
  }

  const chartData = trendData.map((item: any) => ({
    week: item.week || "N/A",
    cases: Number(item.totalCases) || 0,
    deaths: Number(item.totalDeaths) || 0,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Line Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Cases Trend (Line)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="week" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="cases" stroke="#0d9488" strokeWidth={2} name="Cases" />
            <Line type="monotone" dataKey="deaths" stroke="#dc2626" strokeWidth={2} name="Deaths" />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Bar Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Cases Trend (Bar)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="week" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="cases" fill="#0d9488" name="Cases" />
            <Bar dataKey="deaths" fill="#dc2626" name="Deaths" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
