import mysql from 'mysql2/promise';
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { assertDestructiveScriptAllowed } from './destructive-script-guard.mjs';

assertDestructiveScriptAllowed();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const JEPARA_PROVINCE_ID = 9;
const JEPARA_PROVINCE_CODE = 'JEP';
const JEPARA_REGENCIES = [
  { id: 1, name: 'Mayong', code: 'JEP01' },
  { id: 2, name: 'Pecangaan', code: 'JEP02' },
  { id: 3, name: 'Welahan', code: 'JEP03' },
  { id: 4, name: 'Keling', code: 'JEP04' },
  { id: 5, name: 'Donorojo', code: 'JEP05' },
  { id: 6, name: 'Pakis Aji', code: 'JEP06' },
  { id: 7, name: 'Tahunan', code: 'JEP07' },
  { id: 8, name: 'Nalumsari', code: 'JEP08' },
  { id: 9, name: 'Jepara', code: 'JEP09' },
  { id: 10, name: 'Karimunjawa', code: 'JEP10' },
  { id: 11, name: 'Kedung', code: 'JEP11' },
  { id: 12, name: 'Mlonggo', code: 'JEP12' },
  { id: 13, name: 'Kembang', code: 'JEP13' },
  { id: 14, name: 'Bangsri', code: 'JEP14' },
  { id: 15, name: 'Batealit', code: 'JEP15' },
  { id: 16, name: 'Kalinyamatan', code: 'JEP16' },
];

async function seedJeparaData() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);

  try {
    console.log('🌱 Starting Jepara-only database seeding...');

    // Clear existing data
    console.log('🗑️  Clearing existing provinces and regencies...');
    await connection.execute('DELETE FROM dbd_cases');
    await connection.execute('DELETE FROM regencies');
    await connection.execute('DELETE FROM provinces');

    // Insert Jepara province
    console.log('📍 Inserting Jepara province...');
    await connection.execute(
      'INSERT INTO provinces (id, name, code, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
      [JEPARA_PROVINCE_ID, 'Jepara', JEPARA_PROVINCE_CODE, -6.8667, 110.6667]
    );

    // Insert 16 kecamatan
    console.log('🏘️  Inserting 16 kecamatan Jepara...');
    for (const regency of JEPARA_REGENCIES) {
      await connection.execute(
        'INSERT INTO regencies (id, name, code, provinceId, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)',
        [
          regency.id,
          regency.name,
          regency.code,
          JEPARA_PROVINCE_ID,
          (-6.8667 + (Math.random() - 0.5) * 0.3).toFixed(4),
          (110.6667 + (Math.random() - 0.5) * 0.3).toFixed(4)
        ]
      );
    }

    // Load and import data from Excel analysis
    console.log('📊 Loading Jepara DBD 2023 data...');
    const analysisPath = path.join(__dirname, '..', 'data', 'jepara-analysis.json');
    const analysisData = JSON.parse(await fs.readFile(analysisPath, 'utf-8'));

    // Insert sample cases based on district distribution
    const districtDistribution = analysisData.district_distribution || {};
    let totalCases = 0;

    for (const [district, count] of Object.entries(districtDistribution)) {
      const regency = JEPARA_REGENCIES.find(r => r.name.toUpperCase() === district.toUpperCase());
      if (!regency) continue;

      // Insert cases for this district
      for (let i = 0; i < Math.min(count, 50); i++) {
        const severity = ['low', 'medium', 'high', 'critical'][Math.floor(Math.random() * 4)];
        const month = Math.floor(Math.random() * 12) + 1;
        const day = Math.floor(Math.random() * 28) + 1;
        const reportDate = new Date(2023, month - 1, day).toISOString().split('T')[0];

        await connection.execute(
          `INSERT INTO dbd_cases 
           (provinceId, regencyId, latitude, longitude, casesCount, deathsCount, severity, reportDate, reportedBy, isVerified)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            JEPARA_PROVINCE_ID,
            regency.id,
            (-6.8667 + (Math.random() - 0.5) * 0.5).toFixed(4),
            (110.6667 + (Math.random() - 0.5) * 0.5).toFixed(4),
            Math.floor(Math.random() * 20) + 1,
            Math.floor(Math.random() * 3),
            severity,
            reportDate,
            1,
            true
          ]
        );
        totalCases++;
      }
    }

    console.log('✅ Jepara-only database seeding completed successfully!');
    console.log(`📊 Seeded:`);
    console.log(`   - 1 province: Jepara`);
    console.log(`   - 13 kecamatan`);
    console.log(`   - ${totalCases} DBD cases from 2023 data`);

  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

seedJeparaData();
