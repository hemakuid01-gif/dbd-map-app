import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { HeartPulse, Leaf, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import type { ComponentType } from "react";

type AvatarPreset = {
  id: "teal-shield" | "sunset-map" | "violet-pulse" | "emerald-leaf";
  label: string;
  description: string;
  className: string;
  Icon: ComponentType<{ className?: string }>;
};

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "teal-shield", label: "Pelindung Teal", description: "Perisai tepercaya", className: "bg-gradient-to-br from-teal-500 to-cyan-700 text-white", Icon: ShieldCheck },
  { id: "sunset-map", label: "Peta Senja", description: "Penanda wilayah", className: "bg-gradient-to-br from-orange-400 to-rose-600 text-white", Icon: MapPin },
  { id: "violet-pulse", label: "Denyut Ungu", description: "Pemantauan aktif", className: "bg-gradient-to-br from-violet-500 to-indigo-700 text-white", Icon: HeartPulse },
  { id: "emerald-leaf", label: "Daun Hijau", description: "Kesehatan masyarakat", className: "bg-gradient-to-br from-emerald-500 to-lime-700 text-white", Icon: Leaf },
];

export type AvatarPresetId = AvatarPreset["id"];

export function isAvatarPresetId(value: string | null | undefined): value is AvatarPresetId {
  return AVATAR_PRESETS.some((preset) => preset.id === value);
}

function initial(name?: string | null) {
  return name?.trim().charAt(0).toUpperCase() || "A";
}

type ProfileAvatarProps = {
  name?: string | null;
  photoUrl?: string | null;
  preset?: string | null;
  className?: string;
  alt?: string;
};

export default function ProfileAvatar({ name, photoUrl, preset, className, alt }: ProfileAvatarProps) {
  const selectedPreset = isAvatarPresetId(preset) ? AVATAR_PRESETS.find((item) => item.id === preset) : undefined;
  const Icon = selectedPreset?.Icon;

  return (
    <Avatar className={cn("border bg-background", className)}>
      {photoUrl ? <AvatarImage src={photoUrl} alt={alt || `Foto profil ${name || "Admin Dinkes"}`} /> : null}
      <AvatarFallback className={cn("relative overflow-hidden font-semibold", selectedPreset ? selectedPreset.className : "bg-teal-100 text-teal-800")}>
        {Icon ? <Icon aria-hidden="true" className="h-1/2 w-1/2" /> : <span>{initial(name)}</span>}
        {Icon ? <span className="absolute bottom-0.5 right-1 rounded-full bg-black/20 px-1 text-[8px] font-bold leading-3">{initial(name)}</span> : null}
      </AvatarFallback>
    </Avatar>
  );
}

export function DefaultAvatarOption({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-full bg-teal-100 font-semibold text-teal-800", className)}>
      <Sparkles className="h-1/2 w-1/2" aria-hidden="true" />
    </div>
  );
}
