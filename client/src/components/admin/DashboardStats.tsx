import React from "react";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Users, AlertTriangle, MapPin, TrendingUp, Loader2 } from "lucide-react";

interface DashboardStatsProps {
  refreshTrigger?: number;
}

export default function DashboardStats({ refreshTrigger = 0 }: DashboardStatsProps) {
  const utils = trpc.useUtils();
  const { data: stats, isLoading } = trpc.cases.stats.useQuery(undefined, {
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  // Invalidate and refetch when refreshTrigger changes
  React.useEffect(() => {
    if (refreshTrigger > 0) {
      utils.cases.stats.invalidate();
    }
  }, [refreshTrigger, utils]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const statCards = [
    {
      title: "Total Cases",
      value: Number(stats.totalCases) || 0,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950",
    },
    {
      title: "Total Deaths",
      value: Number(stats.totalDeaths) || 0,
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-50 dark:bg-red-950",
    },
    {
      title: "Affected Regencies",
      value: Number(stats.affectedRegencies) || 0,
      icon: MapPin,
      color: "text-teal-600",
      bgColor: "bg-teal-50 dark:bg-teal-950",
    },
    {
      title: "Provinces",
      value: Number(stats.affectedRegencies) || 0,
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card key={index} className="p-6">
            <div className={`${stat.bgColor} rounded-lg p-4 mb-4`}>
              <Icon className={`w-8 h-8 ${stat.color}`} />
            </div>
            <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
            <p className="text-3xl font-bold text-foreground">{stat.value.toLocaleString()}</p>
          </Card>
        );
      })}
    </div>
  );
}
