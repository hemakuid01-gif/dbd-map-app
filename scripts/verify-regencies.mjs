import mysql from 'mysql2/promise';

async function verifyRegencies() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);

  try {
    const result = await connection.execute(
      'SELECT id, name FROM regencies WHERE provinceId = 9 ORDER BY id'
    );
    
    const regencies = result[0];
    console.log(`✅ Found ${regencies.length} regencies in Jepara:`);
    regencies.forEach((r, idx) => {
      console.log(`   ${idx + 1}. ID ${r.id}: ${r.name}`);
    });
    
    // Check for old regencies
    const oldRegencies = regencies.filter(r => 
      r.name === 'Batang' || r.name === 'Ngembalrejo'
    );
    
    if (oldRegencies.length > 0) {
      console.log(`\n⚠️  Found old regencies that should be removed:`);
      oldRegencies.forEach(r => console.log(`   - ${r.name}`));
    } else {
      console.log(`\n✅ No old regencies found (Batang & Ngembalrejo removed)`);
    }
    
    // Check for expected new regencies
    const expectedNames = [
      'Mayong', 'Pecangaan', 'Welahan', 'Keling', 'Donorojo', 'Pakis Aji',
      'Tahunan', 'Nalumsari', 'Jepara', 'Karimunjawa', 'Kedung', 'Mlonggo',
      'Kembang', 'Bangsri', 'Batealit', 'Kalinyamatan'
    ];
    
    const actualNames = regencies.map(r => r.name);
    const missing = expectedNames.filter(name => !actualNames.includes(name));
    const extra = actualNames.filter(name => !expectedNames.includes(name));
    
    if (missing.length > 0) {
      console.log(`\n⚠️  Missing regencies:`);
      missing.forEach(name => console.log(`   - ${name}`));
    }
    
    if (extra.length > 0) {
      console.log(`\n⚠️  Extra regencies:`);
      extra.forEach(name => console.log(`   - ${name}`));
    }
    
    if (missing.length === 0 && extra.length === 0) {
      console.log(`\n✅ All 16 expected regencies present and no extra regencies`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

verifyRegencies();
