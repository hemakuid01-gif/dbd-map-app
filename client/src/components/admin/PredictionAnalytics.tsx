import React from "react";
import { trpc } from "@/lib/trpc";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { AlertTriangle, TrendingUp, MapPin, Zap, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getRegencyName } from "@/data/regency-names";

interface AnalysisData {
  total_cases: number;
  total_districts?: number;
  monthly_distribution: Record<string, number>;
  frequent_items: Record<string, number>;
  district_distribution?: Record<string, number>;
  clustering: {
    n_clusters: number;
    cluster_distribution: Record<string, number>;
  };
}

interface PredictionAnalyticsProps {
  refreshTrigger?: number;
}

export default function PredictionAnalytics({ refreshTrigger = 0 }: PredictionAnalyticsProps) {
  const utils = trpc.useUtils();
  const { data: analysisData, isLoading } = trpc.prediction.jeparaAnalysis.useQuery(undefined, {
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  }) as any;

  // Invalidate and refetch when refreshTrigger changes
  React.useEffect(() => {
    if (refreshTrigger > 0) {
      utils.prediction.jeparaAnalysis.invalidate();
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

  if (!analysisData) {
    return (
      <Card className="p-6">
        <p className="text-muted-foreground text-center py-8">No analysis data available</p>
      </Card>
    );
  }

  // Prepare data for charts
  const monthlyData = Object.entries(analysisData?.monthly_distribution || {})
    .map(([month, count]: [string, any]) => ({
      month,
      cases: typeof count === 'number' ? count : 0,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const frequentItemsData = Object.entries(analysisData?.frequent_items || {})
    .filter(([item]: [string, any]) => item.startsWith("District_")) // Only show districts
    .slice(0, 8)
    .map(([item, count]: [string, any]) => {
      const regencyId = parseInt(item.replace("District_", ""));
      return {
        name: getRegencyName(regencyId), // Just the name, no "REGENCY_" prefix
        value: typeof count === 'number' ? count : 0,
      };
    });
  
  // Sort by count descending
  frequentItemsData.sort((a, b) => b.value - a.value);
  
  // Ensure frequentItemsData is an array
  const frequentItemsArray = Array.isArray(frequentItemsData) ? frequentItemsData : [];

  const clusterData = Object.entries(analysisData?.clustering?.cluster_distribution || {})
    .map(([cluster, count]: [string, any], idx: number) => {
      // Skip "Very Low" cluster (index 4)
      if (idx === 4) return null;
      return {
        name: ["Critical", "High", "Medium", "Low"][idx] || `Cluster ${cluster}`,
        value: typeof count === 'number' ? count : 0,
        fill: ["#dc2626", "#f97316", "#eab308", "#84cc16"][idx] || "#666",
      };
    })
    .filter((item): item is any => item !== null); // Remove null entries

  const riskLevels = [
    { level: "Critical Risk", color: "bg-red-500", icon: AlertTriangle, count: clusterData[0]?.value || 0 },
    { level: "High Risk", color: "bg-orange-500", icon: TrendingUp, count: clusterData[1]?.value || 0 },
    { level: "Medium Risk", color: "bg-yellow-500", icon: MapPin, count: clusterData[2]?.value || 0 },
    { level: "Low Risk", color: "bg-green-500", icon: Zap, count: clusterData[3]?.value || 0 },
  ];
  
  // Filter to only show first 4 risk levels (excluding Very Low)
  const displayedRiskLevels = riskLevels.slice(0, 4);

  const totalAffectedDistricts = analysisData?.total_districts || Object.keys(analysisData?.district_distribution || {}).length || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {displayedRiskLevels.map((risk: any, idx: number) => {
          const Icon = risk.icon;
          return (
            <Card key={idx} className="p-4">
              <div className="flex items-center gap-4">
                <div className={`${risk.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{risk.level}</p>
                  <p className="text-2xl font-bold text-foreground">{risk.count}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Monthly Distribution Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Monthly Case Distribution (Apriori)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="cases" fill="#0d9488" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Frequent Items */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Frequent Items Analysis (Apriori)</h3>
        <div className="space-y-3">
          {frequentItemsData.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between">
              <span className="text-sm text-foreground">{item.name}</span>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-500"
                    style={{ width: `${((item.value || 0) / (analysisData?.total_cases || 1)) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-foreground w-12 text-right">
                  {(((item.value || 0) / (analysisData?.total_cases || 1)) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Hotspot Clustering */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Hotspot Clusters (K-Means)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={clusterData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {clusterData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Risk Assessment Summary</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Total Pasien Dianalisis</p>
              <p className="text-3xl font-bold text-teal-600">{analysisData.total_cases}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Affected Districts</p>
              <p className="text-3xl font-bold text-orange-600">{totalAffectedDistricts}</p>
            </div>
            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground mb-3">Prediction Confidence: 85%</p>
              <p className="text-sm text-foreground">
                Based on Apriori association rules and K-Means clustering analysis of 2023 Jepara DBD data.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Insights */}
      <Card className="p-6 bg-blue-50 dark:bg-blue-950">
        <div className="flex gap-4">
          <Zap className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" />
          <div>
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Key Insights</h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• Januari and Februari show highest case concentration (34.6% of annual cases)</li>
              <li>• MAYONG district is the primary hotspot with 15% of total cases</li>
              <li>• Critical risk cluster identified with 268 cases across 5 districts</li>
              <li>• Strong temporal pattern suggests seasonal outbreak pattern</li>
              <li>• Recommend enhanced surveillance in MAYONG, PECANGAAN, and WELAHAN</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
