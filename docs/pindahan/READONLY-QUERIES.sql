-- Semua contoh di bawah READ-ONLY. Jangan jalankan terhadap target produksi tanpa review.

SELECT DATABASE(), @@version, @@character_set_database, @@collation_database,
       @@sql_mode, @@time_zone, @@system_time_zone;

SELECT TABLE_NAME, TABLE_ROWS, DATA_LENGTH, INDEX_LENGTH, TABLE_COLLATION, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME;

SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'users'
  AND COLUMN_NAME IN ('isPrimaryAdmin', 'username');

SELECT id, hash, created_at
FROM __drizzle_migrations
ORDER BY id;

SHOW FULL TABLES WHERE Table_type = 'VIEW';
SHOW TRIGGERS;
SHOW EVENTS;

-- Hanya tabel master: jumlah baris, bukan isi.
SELECT TABLE_NAME, TABLE_ROWS
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('provinces','regencies','puskesmas','fasyankes');
