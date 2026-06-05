import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, MapPin } from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";

interface CaseFormProps {
  onSuccess?: () => void;
}

export default function CaseForm({ onSuccess }: CaseFormProps) {
  const utils = trpc.useUtils();
  const { user } = useAuth();
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [regencyId, setRegencyId] = useState<number | null>(null);
  const [patientName, setPatientName] = useState("");
  const [casesCount, setCasesCount] = useState("");
  const [deathsCount, setDeathsCount] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [description, setDescription] = useState("");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const { data: provinces } = trpc.provinces.list.useQuery();
  const { data: regencies } = trpc.provinces.regencies.useQuery(provinceId || 0, {
    enabled: !!provinceId,
  });

  // Get selected regency for center coordinates
  const selectedRegency = regencies?.find((r: any) => r.id === regencyId);
  const regencyCenter = selectedRegency ? {
    lat: parseFloat(selectedRegency.latitude),
    lng: parseFloat(selectedRegency.longitude),
  } : undefined;

  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: async () => {
      toast.success("Case reported successfully");
      setPatientName("");
      setCasesCount("");
      setDeathsCount("");
      setSeverity("medium");
      setLatitude("");
      setLongitude("");
      setDescription("");
      setReportDate(new Date().toISOString().split("T")[0]);
      
      // Invalidate all related queries to trigger refetch
      await utils.cases.list.invalidate();
      await utils.cases.stats.invalidate();
      await utils.cases.weeklyTrend.invalidate();
      await utils.prediction.jeparaAnalysis.invalidate();
      await utils.risk.assessments.invalidate();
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

    // Use custom coordinates if provided, otherwise use regency center
    let finalLat = latitude ? parseFloat(latitude) : parseFloat(regency.latitude);
    let finalLng = longitude ? parseFloat(longitude) : parseFloat(regency.longitude);

    // Validate coordinates
    if (isNaN(finalLat) || isNaN(finalLng)) {
      toast.error("Invalid coordinates. Please enter valid latitude and longitude.");
      return;
    }

    if (finalLat < -90 || finalLat > 90) {
      toast.error("Latitude must be between -90 and 90");
      return;
    }

    if (finalLng < -180 || finalLng > 180) {
      toast.error("Longitude must be between -180 and 180");
      return;
    }

    await createCaseMutation.mutateAsync({
      provinceId,
      regencyId,
      latitude: finalLat.toString(),
      longitude: finalLng.toString(),
      casesCount: parseInt(casesCount),
      deathsCount: parseInt(deathsCount),
      severity: severity as "low" | "medium" | "high" | "critical",
      reportDate: new Date(reportDate),
      reportedBy: user?.id || 1,
      description: description || undefined,
      patientName: patientName || undefined,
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

          {/* Patient Name */}
          <div>
            <Label htmlFor="patientName" className="text-sm font-medium">
              Patient Name (Optional)
            </Label>
            <Input
              id="patientName"
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Enter patient name"
              className="mt-1"
            />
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

          {/* Latitude */}
          <div>
            <Label htmlFor="latitude" className="text-sm font-medium">
              Latitude (Optional - uses regency center if empty)
            </Label>
            <Input
              id="latitude"
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="e.g., -6.8667"
              className="mt-1"
            />
          </div>

          {/* Longitude */}
          <div>
            <Label htmlFor="longitude" className="text-sm font-medium">
              Longitude (Optional - uses regency center if empty)
            </Label>
            <Input
              id="longitude"
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="e.g., 110.6667"
              className="mt-1"
            />
          </div>
        </div>

        {/* Location Picker Button */}
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowLocationPicker(true)}
            disabled={!regencyId}
            className="w-full flex items-center justify-center gap-2"
          >
            <MapPin className="w-4 h-4" />
            Pilih Lokasi di Map
          </Button>
          {latitude && longitude && (
            <p className="text-sm text-gray-600 mt-2">
              Lokasi terpilih: {parseFloat(latitude).toFixed(4)}, {parseFloat(longitude).toFixed(4)}
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <Label htmlFor="description" className="text-sm font-medium">
            Description (Optional)
          </Label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter additional details about the case"
            className="mt-1 w-full p-2 border border-input rounded-md bg-background text-foreground"
            rows={4}
          />
        </div>

        {/* Submit Button */}
        <div className="flex gap-4 pt-4">
          <Button type="submit" disabled={createCaseMutation.isPending} className="gap-2">
            {createCaseMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {createCaseMutation.isPending ? "Submitting..." : "Submit Report"}
          </Button>
          <p className="text-xs text-slate-500 self-center">* Required fields</p>
        </div>
      </form>

      {/* Location Picker Modal */}
      {showLocationPicker && (
        <LocationPicker
          initialLat={latitude ? parseFloat(latitude) : undefined}
          initialLng={longitude ? parseFloat(longitude) : undefined}
          regencyCenter={regencyCenter}
          onLocationSelect={(lat, lng) => {
            setLatitude(lat.toString());
            setLongitude(lng.toString());
          }}
          onClose={() => setShowLocationPicker(false)}
        />
      )}
    </Card>
  );
}
