import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LocationPicker } from "@/components/LocationPicker";
import { clinicalStatusLabels, clinicalStatuses, type ClinicalStatus } from "@shared/clinical-status";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CircleUserRound, Info, Loader2, MapPin, Stethoscope } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface CaseFormProps {
  onSuccess?: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

export default function CaseForm({ onSuccess }: CaseFormProps) {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [regencyId, setRegencyId] = useState<number | null>(null);
  const [puskesmasId, setPuskesmasId] = useState<number | null>(null);
  const [fasyankesName, setFasyankesName] = useState("");
  const [patientName, setPatientName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState("");
  const [identityNumber, setIdentityNumber] = useState("");
  const [address, setAddress] = useState("");
  const [travelHistory, setTravelHistory] = useState("");
  const [reportDate, setReportDate] = useState(today);
  const [clinicalStatus, setClinicalStatus] = useState<ClinicalStatus>("outpatient");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [description, setDescription] = useState("");
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const { data: provinces } = trpc.provinces.list.useQuery();
  const { data: regencies } = trpc.provinces.regencies.useQuery(provinceId || 0, { enabled: Boolean(provinceId) });
  const facilityQueryInput = useMemo(() => ({ regencyId: regencyId || undefined }), [regencyId]);
  const { data: puskesmasOptions } = trpc.facilities.puskesmas.useQuery(facilityQueryInput, { enabled: Boolean(regencyId) });
  const { data: fasyankesOptions } = trpc.facilities.fasyankes.useQuery(facilityQueryInput, { enabled: Boolean(regencyId) });
  const isFacilityAccount = user?.role !== "admin" && (user?.organizationRole === "facility_admin" || user?.organizationRole === "facility_staff");
  const myFacilityQuery = trpc.auth.myFacility.useQuery(undefined, { enabled: isFacilityAccount });
  const selectedRegency = regencies?.find((regency) => regency.id === regencyId);
  const regencyCenter = selectedRegency ? { lat: Number(selectedRegency.latitude), lng: Number(selectedRegency.longitude) } : undefined;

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

  const resetForm = () => {
    setPuskesmasId(null);
    setFasyankesName("");
    setPatientName("");
    setDateOfBirth("");
    setWeight("");
    setGender("");
    setIdentityNumber("");
    setAddress("");
    setTravelHistory("");
    setReportDate(today());
    setClinicalStatus("outpatient");
    setLatitude("");
    setLongitude("");
    setDescription("");
  };

  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: async () => {
      resetForm();
      toast.success("Data pasien DBD berhasil dicatat.");
      await Promise.all([
        utils.cases.list.invalidate(),
        utils.cases.managementList.invalidate(),
        utils.cases.stats.invalidate(),
        utils.cases.dashboardStats.invalidate(),
        utils.cases.weeklyTrend.invalidate(),
        utils.cases.patientRecap.invalidate(),
        utils.prediction.jeparaAnalysis.invalidate(),
        utils.risk.assessments.invalidate(),
      ]);
      onSuccess?.();
    },
    onError: (error) => toast.error(error.message || "Data pasien belum dapat disimpan."),
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!provinceId || !regencyId || !reportDate) {
      toast.error("Pilih provinsi, kecamatan, dan tanggal laporan terlebih dahulu.");
      return;
    }
    if (dateOfBirth && calculatedAge === null) {
      toast.error("Tanggal lahir tidak valid untuk tanggal laporan yang dipilih.");
      return;
    }
    if (weight && (!Number.isFinite(Number(weight)) || Number(weight) < 0 || Number(weight) > 500)) {
      toast.error("Berat badan harus berupa angka antara 0 dan 500 kg.");
      return;
    }
    if (!selectedRegency) {
      toast.error("Kecamatan yang dipilih tidak ditemukan.");
      return;
    }

    const finalLat = latitude ? Number(latitude) : Number(selectedRegency.latitude);
    const finalLng = longitude ? Number(longitude) : Number(selectedRegency.longitude);
    if (!Number.isFinite(finalLat) || finalLat < -90 || finalLat > 90 || !Number.isFinite(finalLng) || finalLng < -180 || finalLng > 180) {
      toast.error("Koordinat lokasi tidak valid. Pilih lokasi pada peta atau periksa latitude dan longitude.");
      return;
    }

    await createCaseMutation.mutateAsync({
      provinceId,
      regencyId,
      latitude: finalLat.toString(),
      longitude: finalLng.toString(),
      reportDate: new Date(`${reportDate}T00:00:00`),
      clinicalStatus,
      puskesmasId: puskesmasId || undefined,
      fasyankesName: fasyankesName.trim() || undefined,
      patientName: patientName.trim() || undefined,
      dateOfBirth: dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`) : undefined,
      weight: weight ? Number(weight) : undefined,
      gender: (gender as "male" | "female" | "other" | undefined) || undefined,
      identityNumber: identityNumber.trim() || undefined,
      address: address.trim() || undefined,
      travelHistory: travelHistory.trim() || undefined,
      description: description.trim() || undefined,
    });
  };

  return (
    <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
      <div className="border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-6 py-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-teal-600 p-2.5 text-white"><CircleUserRound className="h-5 w-5" /></div>
          <div><h2 className="text-xl font-bold tracking-tight">Catat Pasien DBD Baru</h2><p className="mt-1 text-sm text-muted-foreground">Satu formulir merepresentasikan satu pasien dan satu laporan kasus.</p></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 p-6">
        <div className="flex gap-3 rounded-xl border border-teal-100 bg-teal-50/70 p-4 text-sm text-teal-950"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" /><p><strong>Rekap dihitung otomatis.</strong> Jumlah pasien, pasien meninggal, dan tren bulanan/tahunan dihitung dari seluruh laporan pasien. Anda tidak perlu mengisi jumlah kasus atau jumlah kematian secara manual.</p></div>

        <section className="space-y-4 border-b pb-7"><div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-700" /><h3 className="font-semibold">1. Lokasi Pasien</h3></div><div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="province">Provinsi <span className="text-destructive">*</span></Label><Select value={provinceId?.toString() || ""} onValueChange={(value) => { setProvinceId(Number(value)); setRegencyId(null); setPuskesmasId(null); setFasyankesName(""); }}><SelectTrigger id="province"><SelectValue placeholder="Pilih provinsi" /></SelectTrigger><SelectContent>{provinces?.map((province) => <SelectItem key={province.id} value={String(province.id)}>{province.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="regency">Kecamatan <span className="text-destructive">*</span></Label><Select value={regencyId?.toString() || ""} onValueChange={(value) => { setRegencyId(Number(value)); setPuskesmasId(null); setFasyankesName(""); }} disabled={!provinceId}><SelectTrigger id="regency"><SelectValue placeholder={provinceId ? "Pilih kecamatan" : "Pilih provinsi dahulu"} /></SelectTrigger><SelectContent>{regencies?.map((regency) => <SelectItem key={regency.id} value={String(regency.id)}>{regency.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="latitude">Latitude <span className="text-muted-foreground">(opsional)</span></Label><Input id="latitude" type="number" step="0.0001" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="Terisi dari kecamatan bila kosong" /></div>
          <div className="space-y-2"><Label htmlFor="longitude">Longitude <span className="text-muted-foreground">(opsional)</span></Label><Input id="longitude" type="number" step="0.0001" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="Terisi dari kecamatan bila kosong" /></div>
        </div><Button type="button" variant="outline" className="mt-4 w-full gap-2" onClick={() => setShowLocationPicker(true)} disabled={!regencyId}><MapPin className="h-4 w-4" /> Pilih Lokasi di Peta</Button>{latitude && longitude ? <p className="mt-2 text-xs text-muted-foreground">Lokasi terpilih: {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}</p> : null}</section>

        <section className="space-y-4 border-b pb-7"><div className="flex items-center gap-2"><CircleUserRound className="h-4 w-4 text-teal-700" /><h3 className="font-semibold">2. Informasi Pasien</h3></div><div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="patientName">Nama pasien <span className="text-muted-foreground">(opsional)</span></Label><Input id="patientName" value={patientName} onChange={(event) => setPatientName(event.target.value)} placeholder="Nama sesuai pencatatan fasilitas" /></div>
          <div className="space-y-2"><Label htmlFor="dateOfBirth">Tanggal lahir <span className="text-muted-foreground">(opsional)</span></Label><Input id="dateOfBirth" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="age">Umur</Label><Input id="age" value={calculatedAge === null ? "" : `${calculatedAge} tahun`} readOnly placeholder="Terhitung dari tanggal lahir" className="bg-muted" /></div>
          <div className="space-y-2"><Label htmlFor="weight">Berat badan (kg) <span className="text-muted-foreground">(opsional)</span></Label><Input id="weight" type="number" min="0" max="500" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="Contoh: 55,5" /></div>
          <div className="space-y-2"><Label htmlFor="gender">Jenis kelamin <span className="text-muted-foreground">(opsional)</span></Label><Select value={gender} onValueChange={setGender}><SelectTrigger id="gender"><SelectValue placeholder="Pilih jenis kelamin" /></SelectTrigger><SelectContent><SelectItem value="male">Laki-laki</SelectItem><SelectItem value="female">Perempuan</SelectItem><SelectItem value="other">Lainnya</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="identityNumber">Nomor identitas <span className="text-muted-foreground">(opsional)</span></Label><Input id="identityNumber" value={identityNumber} onChange={(event) => setIdentityNumber(event.target.value)} placeholder="NIK atau nomor rekam medis" /></div>
          {isFacilityAccount ? <div className="space-y-2 md:col-span-2"><Label>Fasilitas pelapor</Label><Input value={myFacilityQuery.data?.name || "Memuat fasilitas…"} readOnly className="bg-muted" /><p className="text-xs text-muted-foreground">Fasilitas pelapor ditetapkan dari akun Anda untuk menjaga pemisahan data antar layanan kesehatan.</p></div> : <><div className="space-y-2"><Label htmlFor="puskesmas">Puskesmas <span className="text-muted-foreground">(opsional)</span></Label><Select value={puskesmasId?.toString() || ""} onValueChange={(value) => setPuskesmasId(Number(value))} disabled={!regencyId}><SelectTrigger id="puskesmas"><SelectValue placeholder={regencyId ? "Pilih puskesmas" : "Pilih kecamatan dahulu"} /></SelectTrigger><SelectContent>{puskesmasOptions?.map((facility) => <SelectItem key={facility.id} value={String(facility.id)}>{facility.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="fasyankes">Rumah sakit yang mendiagnosis <span className="text-muted-foreground">(opsional)</span></Label><Input id="fasyankes" list="fasyankes-options" value={fasyankesName} onChange={(event) => setFasyankesName(event.target.value)} placeholder="Pilih atau ketik nama rumah sakit" /><datalist id="fasyankes-options">{fasyankesOptions?.map((facility) => <option key={facility.id} value={facility.name} />)}</datalist></div></>}
          <div className="space-y-2 md:col-span-2"><Label htmlFor="address">Alamat <span className="text-muted-foreground">(opsional)</span></Label><textarea id="address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Alamat lengkap pasien" className="min-h-20 w-full rounded-md border border-input bg-background p-2 text-sm" /></div>
          <div className="space-y-2 md:col-span-2"><Label htmlFor="travelHistory">Riwayat perjalanan <span className="text-muted-foreground">(opsional)</span></Label><textarea id="travelHistory" value={travelHistory} onChange={(event) => setTravelHistory(event.target.value)} placeholder="Wilayah yang dikunjungi sebelum sakit, bila ada" className="min-h-20 w-full rounded-md border border-input bg-background p-2 text-sm" /></div>
        </div></section>

        <section className="space-y-4 border-b pb-7"><div className="flex items-center gap-2"><Stethoscope className="h-4 w-4 text-teal-700" /><h3 className="font-semibold">3. Status Laporan dan Klinis</h3></div><div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="reportDate">Tanggal laporan <span className="text-destructive">*</span></Label><Input id="reportDate" type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="clinicalStatus">Status klinis <span className="text-destructive">*</span></Label><Select value={clinicalStatus} onValueChange={(value) => setClinicalStatus(value as ClinicalStatus)}><SelectTrigger id="clinicalStatus"><SelectValue /></SelectTrigger><SelectContent>{clinicalStatuses.map((status) => <SelectItem key={status} value={status}>{clinicalStatusLabels[status]}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Pilih kondisi pasien pada saat laporan dibuat. Status dapat diperbarui bila kondisinya berubah.</p></div>
        </div></section>

        <section className="space-y-2"><Label htmlFor="description">Catatan tambahan <span className="text-muted-foreground">(opsional)</span></Label><textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Informasi penting lain terkait pasien atau laporan" className="min-h-28 w-full rounded-md border border-input bg-background p-2 text-sm" /></section>

        <div className="flex flex-wrap items-center gap-3 border-t pt-6"><Button type="submit" disabled={createCaseMutation.isPending} className="gap-2"><Loader2 className={`h-4 w-4 ${createCaseMutation.isPending ? "animate-spin" : "hidden"}`} />{createCaseMutation.isPending ? "Menyimpan pasien..." : "Simpan Laporan Pasien"}</Button><p className="text-xs text-muted-foreground"><span className="text-destructive">*</span> Wajib diisi</p></div>
      </form>

      {showLocationPicker ? <LocationPicker initialLat={latitude ? Number(latitude) : undefined} initialLng={longitude ? Number(longitude) : undefined} regencyCenter={regencyCenter} onLocationSelect={(lat, lng) => { setLatitude(String(lat)); setLongitude(String(lng)); }} onClose={() => setShowLocationPicker(false)} /> : null}
    </Card>
  );
}
