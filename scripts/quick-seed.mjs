import mysql from 'mysql2/promise';
import { assertDestructiveScriptAllowed } from './destructive-script-guard.mjs';

assertDestructiveScriptAllowed();

const JEPARA_PROVINCE_ID = 9;
const JEPARA_PROVINCE_CODE = 'JEP';
const JEPARA_REGENCIES = [
  { id: 1, name: 'Mayong', code: 'JEP01', lat: -6.7114, lng: 110.7689 },
  { id: 2, name: 'Pecangaan', code: 'JEP02', lat: -6.695, lng: 110.7025 },
  { id: 3, name: 'Welahan', code: 'JEP03', lat: -6.7664, lng: 110.712 },
  { id: 4, name: 'Keling', code: 'JEP04', lat: -6.5124, lng: 110.8734 },
  { id: 5, name: 'Donorojo', code: 'JEP05', lat: -6.4482, lng: 110.9155 },
  { id: 6, name: 'Pakis Aji', code: 'JEP06', lat: -6.5814, lng: 110.7558 },
  { id: 7, name: 'Tahunan', code: 'JEP07', lat: -6.6221, lng: 110.682 },
  { id: 8, name: 'Nalumsari', code: 'JEP08', lat: -6.7346, lng: 110.797 },
  { id: 9, name: 'Jepara', code: 'JEP09', lat: -6.5813, lng: 110.6701 },
  { id: 10, name: 'Karimunjawa', code: 'JEP10', lat: -5.8236, lng: 110.4431 },
  { id: 11, name: 'Kedung', code: 'JEP11', lat: -6.6712, lng: 110.6628 },
  { id: 12, name: 'Mlonggo', code: 'JEP12', lat: -6.524, lng: 110.7051 },
  { id: 13, name: 'Kembang', code: 'JEP13', lat: -6.5087, lng: 110.8107 },
  { id: 14, name: 'Bangsri', code: 'JEP14', lat: -6.5289, lng: 110.7697 },
  { id: 15, name: 'Batealit', code: 'JEP15', lat: -6.636, lng: 110.7558 },
  { id: 16, name: 'Kalinyamatan', code: 'JEP16', lat: -6.7258, lng: 110.7171 },
];

async function quickSeed() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);

  try {
    console.log('🌱 Starting quick Jepara database seeding...');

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

    // Insert 16 kecamatan with accurate coordinates
    console.log('🏘️  Inserting 16 kecamatan Jepara...');
    for (const regency of JEPARA_REGENCIES) {
      await connection.execute(
        'INSERT INTO regencies (id, name, code, provinceId, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)',
        [
          regency.id,
          regency.name,
          regency.code,
          JEPARA_PROVINCE_ID,
          regency.lat,
          regency.lng
        ]
      );
    }

    console.log('✅ Quick database seeding completed successfully!');
    console.log(`📊 Seeded:`);
    console.log(`   - 1 province: Jepara`);
    console.log(`   - 16 kecamatan dengan koordinat akurat`);

  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

quickSeed();
