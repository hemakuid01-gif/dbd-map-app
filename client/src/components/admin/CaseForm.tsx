import React, { useMemo, useState } from "react";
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
  
  // Location fields
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [regencyId, setRegencyId] = useState<number | null>(null);
  const [puskesmasId, setPuskesmasId] = useState<number | null>(null);
  const [fasyankesName, setFasyankesName] = useState("");
  
  // Patient data fields
  const [patientName, setPatientName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState("");
  const [identityNumber, setIdentityNumber] = useState("");
  const [address, setAddress] = useState("");
  const [travelHistory, setTravelHistory] = useState("");
  
  // Case data fields
  const [casesCount, setCasesCount] = useState("");
  const [deathsCount, setDeathsCount] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);
  
  // Location fields
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [description, setDescription] = useState("");
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const { data: provinces } = trpc.provinces.list.useQuery();
  const { data: regencies } = trpc.provinces.regencies.useQuery(provinceId || 0, {
    enabled: !!provinceId,
  });
  const facilityQueryInput = useMemo(() => ({ regencyId: regencyId || undefined }), [regencyId]);
  const { data: puskesmasOptions } = trpc.facilities.puskesmas.useQuery(
    facilityQueryInput,
    { enabled: !!regencyId },
  );
  const { data: fasyankesOptions } = trpc.facilities.fasyankes.useQuery(
    facilityQueryInput,
    { enabled: !!regencyId },
  );

  // Get selected regency for center coordinates
  const selectedRegency = regencies?.find((r: any) => r.id === regencyId);
  const regencyCenter = selectedRegency ? {
    lat: parseFloat(selectedRegency.latitude),
    lng: parseFloat(selectedRegency.longitude),
  } : undefined;

  const calculatedAge = useMemo(() => {
    if (!dateOfBirth) return null;
    const birth = new Date(`${dateOfBirth}T00:00:00Z`);
    const reference = new Date(`${reportDate}T00:00:00Z`);
    if (Number.isNaN(birth.getTime()) || Number.isNaN(reference.getTime())) return null;
    let age = reference.getUTCFullYear() - birth.getUTCFullYear();
    const monthDelta = reference.getUTCMonth() - birth.getUTCMonth();
    if (monthDelta < 0 || (monthDelta === 0 && reference.getUTCDate() < birth.getUTCDate())) age -= 1;
    return age >= 0 && age <= 150 ? age : null;
  }, [dateOfBirth, reportDate]);

  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: async () => {
      toast.success("Case reported successfully");
      // Reset all fields
      setPatientName("");
      setDateOfBirth("");
      setWeight("");
      setPuskesmasId(null);
      setFasyankesName("");
      setGender("");
      setIdentityNumber("");
      setAddress("");
      setTravelHistory("");
      setCasesCount("");
      setDeathsCount("");
      setSeverity("medium");
      setLatitude("");
      setLongitude("");
      setDescription("");
      setReportDate(new Date().toISOString().split("T")[0]);
      
      // Invalidate all related queries to trigger refetch
      await utils.cases.list.invalidate();
      await utils.cases.managementList.invalidate();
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

    if (dateOfBirth && calculatedAge === null) {
      toast.error("Tanggal lahir harus valid dan tidak boleh menghasilkan umur negatif");
      return;
    }

    if (weight && !Number.isFinite(Number(weight))) {
      toast.error("Berat badan harus berupa angka dalam kilogram");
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
      puskesmasId: puskesmasId || undefined,
      fasyankesName: fasyankesName.trim() || undefined,
      patientName: patientName || undefined,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      weight: weight ? parseFloat(weight) : undefined,
      gender: (gender as "male" | "female" | "other" | undefined) || undefined,
      identityNumber: identityNumber || undefined,
      address: address || undefined,
      travelHistory: travelHistory || undefined,
      description: description || undefined,
    });
  };

  return (
    <Card className="p-6 bg-white dark:bg-slate-900">
      <h2 className="text-2xl font-bold text-foreground mb-6">Report New DBD Case</h2>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* SECTION 1: Location */}
        <div className="border-b pb-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Location Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Province */}
            <div>
              <Label htmlFor="province" className="text-sm font-medium">
                Province *
              </Label>
              <Select value={provinceId?.toString() || ""} onValueChange={(v: string) => {
                setProvinceId(v ? parseInt(v) : null);
                setRegencyId(null);
                setPuskesmasId(null);
                setFasyankesName("");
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
              <Select value={regencyId?.toString() || ""} onValueChange={(v: string) => {
                setRegencyId(v ? parseInt(v) : null);
                setPuskesmasId(null);
                setFasyankesName("");
              }} disabled={!provinceId}>
                <SelectTrigger>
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
          <div className="mt-4">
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
        </div>

        {/* SECTION 2: Patient Information */}
        <div className="border-b pb-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Patient Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

            {/* Date of Birth */}
            <div>
              <Label htmlFor="dateOfBirth" className="text-sm font-medium">
                Date of Birth (Optional)
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1"
              />
            </div>

            {/* Puskesmas */}
            <div>
              <Label htmlFor="puskesmas" className="text-sm font-medium">
                Puskesmas (Optional)
              </Label>
              <Select value={puskesmasId?.toString() || ""} onValueChange={(value) => setPuskesmasId(value ? parseInt(value) : null)} disabled={!regencyId}>
                <SelectTrigger>
                  <SelectValue placeholder={regencyId ? "Select Puskesmas" : "Select regency first"} />
                </SelectTrigger>
                <SelectContent>
                  {puskesmasOptions?.map((facility) => (
                    <SelectItem key={facility.id} value={facility.id.toString()}>{facility.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Diagnosing facility */}
            <div>
              <Label htmlFor="fasyankes" className="text-sm font-medium">
                Fasyankes yang Mendiagnosa (Optional)
              </Label>
              <Input
                id="fasyankes"
                list="fasyankes-options"
                value={fasyankesName}
                onChange={(e) => setFasyankesName(e.target.value)}
                placeholder={fasyankesOptions?.length ? "Pilih atau ketik nama fasyankes" : "Ketik nama rumah sakit/klinik"}
                className="mt-1"
              />
              <datalist id="fasyankes-options">
                {fasyankesOptions?.map((facility) => <option key={facility.id} value={facility.name} />)}
              </datalist>
            </div>

            {/* Calculated age */}
            <div>
              <Label htmlFor="age" className="text-sm font-medium">Age (Auto-calculated)</Label>
              <Input id="age" type="text" value={calculatedAge === null ? "" : `${calculatedAge} tahun`} readOnly placeholder="Isi tanggal lahir" className="mt-1 bg-muted" />
            </div>

            {/* Weight */}
            <div>
              <Label htmlFor="weight" className="text-sm font-medium">Weight (kg) (Optional)</Label>
              <Input id="weight" type="number" min="0" max="500" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g., 55.5" className="mt-1" />
            </div>

            {/* Gender */}
            <div>
              <Label htmlFor="gender" className="text-sm font-medium">
                Gender (Optional)
              </Label>
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Identity Number */}
            <div>
              <Label htmlFor="identityNumber" className="text-sm font-medium">
                Identity Number (Optional)
              </Label>
              <Input
                id="identityNumber"
                type="text"
                value={identityNumber}
                onChange={(e) => setIdentityNumber(e.target.value)}
                placeholder="e.g., KTP/NIK"
                className="mt-1"
              />
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <Label htmlFor="address" className="text-sm font-medium">
                Address (Optional)
              </Label>
              <textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter full address"
                className="mt-1 w-full p-2 border border-input rounded-md bg-background text-foreground"
                rows={3}
              />
            </div>

            {/* Travel History */}
            <div className="md:col-span-2">
              <Label htmlFor="travelHistory" className="text-sm font-medium">
                Travel History (Optional)
              </Label>
              <textarea
                id="travelHistory"
                value={travelHistory}
                onChange={(e) => setTravelHistory(e.target.value)}
                placeholder="Enter travel history and locations visited"
                className="mt-1 w-full p-2 border border-input rounded-md bg-background text-foreground"
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: Case Details */}
        <div className="border-b pb-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Case Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

            {/* Number of Cases */}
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

            {/* Number of Deaths */}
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

            {/* Severity Level */}
            <div>
              <Label htmlFor="severity" className="text-sm font-medium">
                Severity Level *
              </Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* SECTION 4: Additional Information */}
        <div className="pb-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Additional Information</h3>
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
        </div>

        {/* Submit Button */}
        <div className="flex gap-4 pt-4 border-t">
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
