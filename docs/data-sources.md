# Reference Data Sources

The Puskesmas reference names seeded for Jepara come from the Central Java Provincial Health Office publication **Data Dasar Puskesmas dan Rumah Sakit Provinsi Jawa Tengah Tahun 2014**, page 36, which lists 21 facilities for Kabupaten Jepara:

> [Official page 36](http://dinkesjatengprov.go.id/v2018/dokumen/alamat_Pus_RS_15/alamat15/files/basic-html/page36.html)

The application stores the names and their Jepara regency associations as reference data only. Addresses and phone numbers were intentionally left nullable rather than copied from an older publication without current verification. Fasyankes diagnosing a case can be selected from existing master rows or entered by an admin in the report workflow; new names are normalized and persisted in the separate `fasyankes` table.
