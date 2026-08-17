export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Belum diisi" | "Lemah" | "Cukup" | "Kuat" | "Sangat kuat";
  percent: number;
  colorClass: string;
  guidance: string;
};

export function assessPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: "Belum diisi", percent: 0, colorClass: "bg-slate-300", guidance: "Gunakan minimal 12 karakter agar lebih aman." };
  const categories = [/[a-z]/.test(password), /[A-Z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
  const lengthPoints = password.length >= 12 ? 2 : password.length >= 8 ? 1 : 0;
  const rawScore = Math.min(4, lengthPoints + Math.max(0, categories - 1));
  const score = rawScore as PasswordStrength["score"];
  if (score === 0 || score === 1) return { score, label: "Lemah", percent: 25, colorClass: "bg-red-500", guidance: "Tambahkan panjang kata sandi serta huruf besar, angka, atau simbol." };
  if (score === 2) return { score, label: "Cukup", percent: 50, colorClass: "bg-amber-500", guidance: "Gunakan minimal 12 karakter dan kombinasikan beberapa jenis karakter." };
  if (score === 3) return { score, label: "Kuat", percent: 75, colorClass: "bg-teal-600", guidance: "Sudah baik. Hindari memakai informasi pribadi atau kata yang mudah ditebak." };
  return { score, label: "Sangat kuat", percent: 100, colorClass: "bg-emerald-600", guidance: "Gunakan kata sandi ini hanya untuk akun ini dan jangan dibagikan." };
}
