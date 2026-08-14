import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Loader2, Calendar } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TrendChartProps {
  refreshTrigger?: number;
}

export default function TrendChart({ refreshTrigger = 0 }: TrendChartProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  
  const utils = trpc.useUtils();
  
  // Build query input with optional date range
  const queryInput = useMemo(() => {
    const input: any = {};
    if (startDate) {
      input.startDate = new Date(startDate);
    }
    if (endDate) {
      input.endDate = new Date(endDate);
    }
    return Object.keys(input).length > 0 ? input : undefined;
  }, [startDate, endDate]);
  
  const { data: trendData, isLoading } = trpc.cases.weeklyTrend.useQuery(queryInput || {}, {
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  // Invalidate and refetch when refreshTrigger changes
  React.useEffect(() => {
    if (refreshTrigger > 0) {
      utils.cases.weeklyTrend.invalidate();
    }
  }, [refreshTrigger, utils]);

  // Data is already filtered by backend, no need for client-side filtering
  const filteredData = trendData || [];

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
  };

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

  if (!filteredData || filteredData.length === 0) {
    return (
      <div className="space-y-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filter by Date Range</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilter(!showFilter)}
            >
              {showFilter ? "Hide" : "Show"}
            </Button>
          </div>
          
          {showFilter && (
            <div className="mt-4 flex gap-4 items-end">
              <div className="flex-1">
                <label className="text-xs font-medium text-muted-foreground">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-medium text-muted-foreground">End Date</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearFilter}
              >
                Clear
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Weekly Trend</h3>
          <p className="text-muted-foreground text-center py-8">No data available for selected date range</p>
        </Card>
      </div>
    );
  }

  const chartData = filteredData.map((item: any) => ({
    week: item.week || "N/A",
    cases: Number(item.totalCases) || 0,
    deaths: Number(item.totalDeaths) || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Date Filter */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filter by Date Range</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFilter(!showFilter)}
          >
            {showFilter ? "Hide" : "Show"}
          </Button>
        </div>
        
        {showFilter && (
          <div className="mt-4 flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilter}
            >
              Clear
            </Button>
          </div>
        )}
      </Card>

      {/* Charts */}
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
    </div>
  );
}
