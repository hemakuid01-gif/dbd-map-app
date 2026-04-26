import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface CaseFormProps {
  onSuccess?: () => void;
}

export default function CaseForm({ onSuccess }: CaseFormProps) {
  const { user } = useAuth();
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [regencyId, setRegencyId] = useState<number | null>(null);
  const [casesCount, setCasesCount] = useState("");
  const [deathsCount, setDeathsCount] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);

  const { data: provinces } = trpc.provinces.list.useQuery();
  const { data: regencies } = trpc.provinces.regencies.useQuery(provinceId || 0, {
    enabled: !!provinceId,
  });

  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: () => {
      toast.success("Case reported successfully");
      setCasesCount("");
      setDeathsCount("");
      setSeverity("medium");
      setReportDate(new Date().toISOString().split("T")[0]);
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to report case");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!provinceId || !regencyId || !casesCount || !deathsCount) {
      toast.error("Please fill all required fields");
      return;
    }

    const caseData = provinces?.find((p: any) => p.id === provinceId);
    const regency = regencies?.find((r: any) => r.id === regencyId);

    if (!caseData || !regency) {
      toast.error("Invalid province or regency");
      return;
    }

    await createCaseMutation.mutateAsync({
      provinceId,
      regencyId,
      latitude: regency.latitude.toString(),
      longitude: regency.longitude.toString(),
      casesCount: parseInt(casesCount),
      deathsCount: parseInt(deathsCount),
      severity: severity as "low" | "medium" | "high" | "critical",
      reportDate: new Date(reportDate),
      reportedBy: user?.id || 1,
      description: undefined,
    });
  };

  return (
    <Card className="p-6 bg-white dark:bg-slate-900">
      <h2 className="text-2xl font-bold text-foreground mb-6">Report New DBD Case</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Province */}
          <div>
            <Label htmlFor="province" className="text-sm font-medium">
              Province *
            </Label>
            <Select value={provinceId?.toString() || ""} onValueChange={(v: string) => {
              setProvinceId(v ? parseInt(v) : null);
              setRegencyId(null);
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Select province" />
              </SelectTrigger>
              <SelectContent>
                {provinces?.map((prov: any) => (
                  <SelectItem key={prov.id} value={prov.id.toString()}>
                    {prov.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Regency */}
          <div>
            <Label htmlFor="regency" className="text-sm font-medium">
              Regency/City *
            </Label>
            <Select value={regencyId?.toString() || ""} onValueChange={(v: string) => setRegencyId(v ? parseInt(v) : null)}>
              <SelectTrigger disabled={!provinceId}>
                <SelectValue placeholder="Select regency" />
              </SelectTrigger>
              <SelectContent>
                {regencies?.map((reg: any) => (
                  <SelectItem key={reg.id} value={reg.id.toString()}>
                    {reg.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Cases Count */}
          <div>
            <Label htmlFor="casesCount" className="text-sm font-medium">
              Number of Cases *
            </Label>
            <Input
              id="casesCount"
              type="number"
              min="1"
              value={casesCount}
              onChange={(e) => setCasesCount(e.target.value)}
              placeholder="Enter number of cases"
              className="mt-1"
            />
          </div>

          {/* Deaths Count */}
          <div>
            <Label htmlFor="deathsCount" className="text-sm font-medium">
              Number of Deaths *
            </Label>
            <Input
              id="deathsCount"
              type="number"
              min="0"
              value={deathsCount}
              onChange={(e) => setDeathsCount(e.target.value)}
              placeholder="Enter number of deaths"
              className="mt-1"
            />
          </div>

          {/* Severity */}
          <div>
            <Label htmlFor="severity" className="text-sm font-medium">
              Severity Level *
            </Label>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Report Date */}
          <div>
            <Label htmlFor="reportDate" className="text-sm font-medium">
              Report Date *
            </Label>
            <Input
              id="reportDate"
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-4 pt-4">
          <Button type="submit" disabled={createCaseMutation.isPending} className="gap-2">
            {createCaseMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {createCaseMutation.isPending ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
