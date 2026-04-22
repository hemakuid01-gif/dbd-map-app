#!/usr/bin/env python3
"""
Import Jepara DBD data into database with proper parsing and analysis.
Implements Apriori and K-Means clustering for prediction.
"""

import pandas as pd
import numpy as np
from datetime import datetime
import json
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from itertools import combinations
from collections import defaultdict

# Read the data
xls_file = "/home/ubuntu/upload/DBDELEKTRONIKALLPUSKESMASTH2023KAB.JEPARA.xls"
df = pd.read_excel(xls_file, sheet_name='DBD-03', header=None)

print("=" * 60)
print("JEPARA DBD DATA ANALYSIS & PREDICTION")
print("=" * 60)

# Find the actual header row (usually contains "No", "Minggu", "Bulan", etc.)
header_row = None
for i in range(min(20, len(df))):
    row_str = str(df.iloc[i].tolist()).lower()
    if 'minggu' in row_str and 'bulan' in row_str:
        header_row = i
        break

if header_row is None:
    header_row = 3  # Default assumption

print(f"\nHeader row found at: {header_row}")

# Extract data starting from header
df_data = df.iloc[header_row+1:].copy()
df_data.columns = df.iloc[header_row].values

# Clean column names
df_data.columns = [str(col).strip() for col in df_data.columns]

print(f"\nData shape: {df_data.shape}")
print(f"Columns: {list(df_data.columns[:15])}")

# Filter valid data (must have month and year)
valid_months = ['Januari', 'Pebruari', 'Maret', 'April', 'Mei', 'Juni', 
                'Juli', 'Agustus', 'September', 'Oktober', 'Nopember', 'Desember']

# Find month and year columns
month_col = None
year_col = None
for col in df_data.columns:
    if 'bulan' in str(col).lower():
        month_col = col
    if 'tahun' in str(col).lower():
        year_col = col

print(f"\nMonth column: {month_col}")
print(f"Year column: {year_col}")

# Filter data
if month_col and year_col:
    df_clean = df_data[df_data[month_col].isin(valid_months)].copy()
    df_clean = df_clean[df_clean[year_col] == 2023].copy()
else:
    df_clean = df_data.copy()

print(f"\nCleaned data shape: {df_clean.shape}")

# Extract key information
records = []
for idx, row in df_clean.iterrows():
    try:
        # Get relevant columns
        record = {}
        
        # Find columns by pattern matching
        for col in df_clean.columns:
            col_lower = str(col).lower()
            
            if 'no' in col_lower and 'no' not in record:
                record['no'] = row[col]
            elif 'minggu' in col_lower and 'minggu' not in record:
                record['minggu'] = row[col]
            elif 'bulan' in col_lower and 'bulan' not in record:
                record['bulan'] = row[col]
            elif 'tahun' in col_lower and 'tahun' not in record:
                record['tahun'] = row[col]
            elif 'umur' in col_lower and 'umur' not in record:
                record['kel_umur'] = row[col]
            elif 'kelamin' in col_lower and 'kelamin' not in record:
                record['jenis_kelamin'] = row[col]
            elif 'kelurahan' in col_lower and 'kelurahan' not in record:
                record['kelurahan'] = row[col]
            elif 'kecamatan' in col_lower and 'kecamatan' not in record:
                record['kecamatan'] = row[col]
            elif 'diagnosa' in col_lower or 'hasil' in col_lower:
                if 'diagnosa' not in record:
                    record['diagnosa'] = row[col]
        
        if record.get('bulan') in valid_months:
            records.append(record)
    except:
        continue

print(f"\nExtracted {len(records)} valid records")

# Create analysis dataframe
if records:
    df_analysis = pd.DataFrame(records)
    
    print(f"\n" + "=" * 60)
    print("DATA SUMMARY")
    print("=" * 60)
    
    print(f"\nTotal cases: {len(df_analysis)}")
    print(f"\nCases by month:")
    if 'bulan' in df_analysis.columns:
        month_counts = df_analysis['bulan'].value_counts()
        for month in valid_months:
            count = month_counts.get(month, 0)
            print(f"  {month}: {count}")
    
    print(f"\nCases by district:")
    if 'kecamatan' in df_analysis.columns:
        district_counts = df_analysis['kecamatan'].value_counts()
        for district, count in district_counts.head(10).items():
            print(f"  {district}: {count}")
    
    # APRIORI ANALYSIS
    print(f"\n" + "=" * 60)
    print("APRIORI ANALYSIS - ASSOCIATION RULES")
    print("=" * 60)
    
    # Create itemsets for apriori
    itemsets = []
    for idx, row in df_analysis.iterrows():
        items = []
        if pd.notna(row.get('bulan')):
            items.append(f"Month_{row['bulan']}")
        if pd.notna(row.get('kecamatan')):
            items.append(f"District_{str(row['kecamatan'])[:10]}")
        if pd.notna(row.get('kel_umur')):
            items.append(f"AgeGroup_{row['kel_umur']}")
        itemsets.append(set(items))
    
    # Find frequent itemsets (support > 0.02)
    min_support = 0.02
    item_counts = defaultdict(int)
    
    for itemset in itemsets:
        for item in itemset:
            item_counts[item] += 1
    
    frequent_items = {item: count for item, count in item_counts.items() 
                     if count / len(itemsets) >= min_support}
    
    print(f"\nFrequent items (support >= {min_support*100}%):")
    for item, count in sorted(frequent_items.items(), key=lambda x: x[1], reverse=True)[:10]:
        support = count / len(itemsets) * 100
        print(f"  {item}: {support:.1f}% ({count} cases)")
    
    # K-MEANS CLUSTERING
    print(f"\n" + "=" * 60)
    print("K-MEANS CLUSTERING - HOTSPOT IDENTIFICATION")
    print("=" * 60)
    
    # Prepare data for clustering
    # Create features: month, district, age group
    month_map = {month: i for i, month in enumerate(valid_months)}
    
    X_data = []
    labels = []
    
    for idx, row in df_analysis.iterrows():
        month_num = month_map.get(row.get('bulan'), 0)
        
        # Create feature vector
        features = [month_num]
        
        # Add district encoding
        if pd.notna(row.get('kecamatan')):
            labels.append(str(row['kecamatan'])[:20])
            X_data.append([month_num, hash(str(row['kecamatan'])) % 100])
    
    if X_data:
        X = np.array(X_data)
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        
        # Apply K-Means with 5 clusters (hotspot levels)
        kmeans = KMeans(n_clusters=5, random_state=42, n_init=10)
        clusters = kmeans.fit_predict(X_scaled)
        
        # Analyze clusters
        cluster_analysis = defaultdict(list)
        for i, cluster in enumerate(clusters):
            if i < len(labels):
                cluster_analysis[cluster].append(labels[i])
        
        print(f"\nIdentified {len(set(clusters))} hotspot clusters:")
        for cluster_id in sorted(cluster_analysis.keys()):
            items = cluster_analysis[cluster_id]
            print(f"\n  Cluster {cluster_id} (Hotspot Level {cluster_id+1}):")
            print(f"    Cases: {len(items)}")
            print(f"    Top locations: {set(items)}")
    
    # Save analysis results
    analysis_results = {
        'total_cases': len(df_analysis),
        'total_districts': df_analysis['kecamatan'].nunique() if 'kecamatan' in df_analysis.columns else 0,
        'total_villages': df_analysis['kelurahan'].nunique() if 'kelurahan' in df_analysis.columns else 0,
        'monthly_distribution': df_analysis['bulan'].value_counts().to_dict() if 'bulan' in df_analysis.columns else {},
        'frequent_items': {k: v for k, v in frequent_items.items()},
        'timestamp': datetime.now().isoformat()
    }
    
    with open('/home/ubuntu/dbd-map-app/data/jepara-analysis.json', 'w') as f:
        json.dump(analysis_results, f, indent=2, default=str)
    
    print(f"\n" + "=" * 60)
    print("Analysis saved to: /home/ubuntu/dbd-map-app/data/jepara-analysis.json")
    print("=" * 60)
else:
    print("No valid records found in the data")
