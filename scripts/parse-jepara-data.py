#!/usr/bin/env python3
"""
Parse Jepara DBD data from Excel and extract key information for analysis.
"""

import pandas as pd
import numpy as np
from datetime import datetime
import json

# Read the data
xls_file = "/home/ubuntu/upload/DBDELEKTRONIKALLPUSKESMASTH2023KAB.JEPARA.xls"
df = pd.read_excel(xls_file, sheet_name='DBD-03')

# The data structure appears to be:
# Row 0: Headers
# Columns: No, Minggu, Bulan, Tahun, Kasus, Kel.Umur, Jenis Kelamin, etc.

# Let's extract the actual data by finding the header row
print("Analyzing data structure...")
print(f"Total rows: {len(df)}")
print(f"First few rows:")
print(df.iloc[0:5, 0:10])

# Extract numeric and categorical columns
# Looking for: No, Minggu, Bulan, Tahun, Kasus, Kel.Umur, Jenis Kelamin, Alamat, Kelurahan, Kecamatan

# Identify key columns by position (based on typical DBD form structure)
data_records = []

for idx, row in df.iterrows():
    # Skip header rows and empty rows
    if idx < 2:
        continue
    
    try:
        # Extract relevant fields
        record = {
            'no': row.iloc[0] if pd.notna(row.iloc[0]) else None,
            'minggu': row.iloc[1] if pd.notna(row.iloc[1]) else None,
            'bulan': row.iloc[2] if pd.notna(row.iloc[2]) else None,
            'tahun': row.iloc[3] if pd.notna(row.iloc[3]) else None,
            'kasus': row.iloc[4] if pd.notna(row.iloc[4]) else None,
            'kel_umur': row.iloc[5] if pd.notna(row.iloc[5]) else None,
            'jenis_kelamin': row.iloc[6] if pd.notna(row.iloc[6]) else None,
            'alamat': row.iloc[7] if pd.notna(row.iloc[7]) else None,
            'kelurahan': row.iloc[8] if pd.notna(row.iloc[8]) else None,
            'kecamatan': row.iloc[9] if pd.notna(row.iloc[9]) else None,
            'faskes': row.iloc[10] if pd.notna(row.iloc[10]) else None,
        }
        
        # Only add if it has meaningful data
        if record['bulan'] and record['tahun']:
            data_records.append(record)
    except:
        continue

print(f"\nExtracted {len(data_records)} records")
print(f"\nSample records:")
for i, rec in enumerate(data_records[:5]):
    print(f"{i}: {rec}")

# Analyze the data
if data_records:
    df_clean = pd.DataFrame(data_records)
    
    print(f"\n\nData Analysis:")
    print(f"Months: {df_clean['bulan'].unique()}")
    print(f"Age groups: {df_clean['kel_umur'].unique()}")
    print(f"Gender: {df_clean['jenis_kelamin'].unique()}")
    print(f"Districts: {df_clean['kecamatan'].nunique()} unique")
    print(f"Villages: {df_clean['kelurahan'].nunique()} unique")
    
    # Statistics
    print(f"\n\nStatistics:")
    print(f"Total cases: {len(df_clean)}")
    print(f"Cases by month:")
    print(df_clean['bulan'].value_counts().sort_index())
    print(f"\nCases by gender:")
    print(df_clean['jenis_kelamin'].value_counts())
    print(f"\nCases by age group:")
    print(df_clean['kel_umur'].value_counts())
    
    # Save to JSON for later use
    with open('/home/ubuntu/dbd-map-app/data/jepara-dbd-2023.json', 'w') as f:
        json.dump(data_records, f, indent=2, default=str)
    
    print(f"\n\nData saved to /home/ubuntu/dbd-map-app/data/jepara-dbd-2023.json")
