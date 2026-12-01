import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { assertDestructiveScriptAllowed } from "./destructive-script-guard.mjs";

dotenv.config();
assertDestructiveScriptAllowed();

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Sample Indonesian provinces with coordinates
const provinces = [
  { name: "Aceh", code: "AC", latitude: 4.6951, longitude: 96.7493 },
  { name: "Sumatera Utara", code: "SU", latitude: 2.1154, longitude: 99.5451 },
  { name: "Sumatera Barat", code: "SB", latitude: -0.9492, longitude: 100.3543 },
  { name: "Riau", code: "RI", latitude: 0.2934, longitude: 101.4430 },
  { name: "Jambi", code: "JA", latitude: -1.6101, longitude: 103.6137 },
  { name: "Sumatera Selatan", code: "SS", latitude: -3.7957, longitude: 104.7488 },
  { name: "Lampung", code: "LA", latitude: -4.7164, longitude: 105.2648 },
  { name: "Bangka Belitung", code: "BB", latitude: -2.7258, longitude: 106.4348 },
  { name: "DKI Jakarta", code: "JK", latitude: -6.2088, longitude: 106.8456 },
  { name: "Jawa Barat", code: "JB", latitude: -6.9175, longitude: 107.6412 },
  { name: "Jawa Tengah", code: "JT", latitude: -7.1507, longitude: 110.1428 },
  { name: "DI Yogyakarta", code: "YO", latitude: -7.7956, longitude: 110.3695 },
  { name: "Jawa Timur", code: "JI", latitude: -7.5500, longitude: 112.7500 },
  { name: "Banten", code: "BT", latitude: -6.4058, longitude: 106.0640 },
  { name: "Bali", code: "BA", latitude: -8.6705, longitude: 115.2126 },
  { name: "Nusa Tenggara Barat", code: "NB", latitude: -8.6500, longitude: 117.3616 },
  { name: "Nusa Tenggara Timur", code: "NT", latitude: -8.6573, longitude: 121.0331 },
  { name: "Kalimantan Barat", code: "KB", latitude: -0.0263, longitude: 109.3425 },
  { name: "Kalimantan Tengah", code: "KT", latitude: -1.6815, longitude: 113.7618 },
  { name: "Kalimantan Selatan", code: "KS", latitude: -3.0926, longitude: 115.2838 },
  { name: "Kalimantan Timur", code: "KI", latitude: 0.5116, longitude: 116.4754 },
  { name: "Sulawesi Utara", code: "SN", latitude: 1.5527, longitude: 124.8235 },
  { name: "Sulawesi Tengah", code: "ST", latitude: -1.4300, longitude: 121.4456 },
  { name: "Sulawesi Selatan", code: "SS2", latitude: -5.1477, longitude: 119.4327 },
  { name: "Sulawesi Tenggara", code: "SE", latitude: -4.0435, longitude: 122.2381 },
  { name: "Gorontalo", code: "GO", latitude: 0.6369, longitude: 122.4367 },
  { name: "Maluku", code: "MA", latitude: -3.1956, longitude: 129.5675 },
  { name: "Maluku Utara", code: "MU", latitude: 1.5709, longitude: 127.7865 },
  { name: "Papua Barat", code: "PB", latitude: -1.3521, longitude: 132.1789 },
  { name: "Papua", code: "PA", latitude: -4.5709, longitude: 136.8894 },
  { name: "Papua Tengah", code: "PT", latitude: -4.5000, longitude: 138.0000 },
  { name: "Papua Pegunungan", code: "PP", latitude: -4.0000, longitude: 137.0000 },
  { name: "Papua Selatan", code: "PS", latitude: -8.0000, longitude: 135.0000 },
  { name: "Kalimantan Utara", code: "KU", latitude: 3.2731, longitude: 115.5639 },
];

// Sample regencies for a few provinces (simplified)
const regencies = [
  { name: "Jakarta Pusat", code: "JKP", provinceId: 9, latitude: -6.1751, longitude: 106.8249 },
  { name: "Jakarta Selatan", code: "JKS", provinceId: 9, latitude: -6.2662, longitude: 106.8000 },
  { name: "Jakarta Utara", code: "JKU", provinceId: 9, latitude: -6.1315, longitude: 106.8701 },
  { name: "Bandung", code: "BDG", provinceId: 10, latitude: -6.9175, longitude: 107.6412 },
  { name: "Bogor", code: "BGR", provinceId: 10, latitude: -6.5971, longitude: 106.7854 },
  { name: "Depok", code: "DPK", provinceId: 10, latitude: -6.4029, longitude: 106.8189 },
  { name: "Semarang", code: "SMG", provinceId: 11, latitude: -6.9667, longitude: 110.4167 },
  { name: "Surabaya", code: "SBY", provinceId: 13, latitude: -7.2500, longitude: 112.7500 },
  { name: "Malang", code: "MLG", provinceId: 13, latitude: -7.9797, longitude: 112.6304 },
  { name: "Denpasar", code: "DPS", provinceId: 15, latitude: -8.6705, longitude: 115.2126 },
];

try {
  console.log("Seeding provinces...");
  for (const province of provinces) {
    await connection.execute(
      "INSERT INTO provinces (name, code, latitude, longitude) VALUES (?, ?, ?, ?)",
      [province.name, province.code, province.latitude, province.longitude]
    );
  }
  console.log(`✓ Inserted ${provinces.length} provinces`);

  console.log("Seeding regencies...");
  for (const regency of regencies) {
    await connection.execute(
      "INSERT INTO regencies (name, code, provinceId, latitude, longitude) VALUES (?, ?, ?, ?, ?)",
      [regency.name, regency.code, regency.provinceId, regency.latitude, regency.longitude]
    );
  }
  console.log(`✓ Inserted ${regencies.length} regencies`);

  console.log("✓ Database seeding completed successfully!");
} catch (error) {
  console.error("Error seeding database:", error);
} finally {
  await connection.end();
}
