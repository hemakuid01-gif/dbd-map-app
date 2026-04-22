#!/usr/bin/env python3
"""
Extract and analyze Jepara DBD case data with Apriori and K-Means clustering.
"""

import pandas as pd
import numpy as np
from datetime import datetime
import json
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from collections import defaultdict

# Read Excel file
xls_file = "/home/ubuntu/upload/DBDELEKTRONIKALLPUSKESMASTH2023KAB.JEPARA.xls"
df = pd.read_excel(xls_file, sheet_name='DBD-03', header=None)

print("=" * 70)
print("JEPARA DBD DATA EXTRACTION & ANALYSIS")
print("=" * 70)

# Data structure: NO, MINGGU, BULAN, TAHUN, MINGGU_KE, etc.
# Starting from row 8 (header) and row 9 (data)

# Extract header from row 8
header_row = 8
headers = df.iloc[header_row].tolist()
print(f"\nHeaders (row {header_row}):")
for i, h in enumerate(headers[:10]):
    print(f"  Col {i}: {h}")

# Extract data from row 9 onwards
data_rows = []
for idx in range(9, len(df)):
    row = df.iloc[idx]
    # Check if row has data (first column should be a number)
    if pd.notna(row.iloc[0]) and isinstance(row.iloc[0], (int, float)):
        data_rows.append(row.tolist())

print(f"\nTotal data rows extracted: {len(data_rows)}")

# Create DataFrame with extracted data
columns = ['NO', 'MINGGU', 'BULAN', 'TAHUN', 'MINGGU_KE', 'NAMA_PASIEN', 'ALAMAT', 
           'KELURAHAN', 'KECAMATAN', 'PUSKESMAS', 'FASYANKES', 'UMUR', 'JENIS_KELAMIN', 'DIAGNOSA']

# Convert to numpy array for slicing
data_array = np.array(data_rows)
df_cases = pd.DataFrame(data_array[:, :len(columns)] if data_array.shape[1] >= len(columns) else data_array, 
                        columns=columns[:data_array.shape[1]])

print(f"\nDataFrame shape: {df_cases.shape}")
print(f"\nFirst 5 rows:")
print(df_cases.head())

# Clean data
df_cases['BULAN'] = df_cases['BULAN'].astype(str)
df_cases['TAHUN'] = df_cases['TAHUN'].astype(int)
df_cases['MINGGU_KE'] = pd.to_numeric(df_cases['MINGGU_KE'], errors='coerce')

valid_months = ['Januari', 'Pebruari', 'Maret', 'April', 'Mei', 'Juni', 
                'Juli', 'Agustus', 'September', 'Oktober', 'Nopember', 'Desember']

df_clean = df_cases[df_cases['BULAN'].isin(valid_months) & (df_cases['TAHUN'] == 2023)].copy()

print(f"\n" + "=" * 70)
print(f"CLEANED DATA: {len(df_clean)} valid cases")
print("=" * 70)

# Analysis
print(f"\nCases by month:")
month_dist = df_clean['BULAN'].value_counts()
for month in valid_months:
    count = month_dist.get(month, 0)
    if count > 0:
        print(f"  {month}: {count}")

print(f"\nCases by district (top 10):")
if 'KECAMATAN' in df_clean.columns:
    district_dist = df_clean['KECAMATAN'].value_counts().head(10)
    for district, count in district_dist.items():
        print(f"  {district}: {count}")

# ============================================================
# APRIORI ANALYSIS
# ============================================================
print(f"\n" + "=" * 70)
print("APRIORI ANALYSIS - ASSOCIATION RULES")
print("=" * 70)

# Create transactions (itemsets)
transactions = []
for idx, row in df_clean.iterrows():
    items = set()
    
    # Add month
    if pd.notna(row.get('BULAN')):
        items.add(f"Month_{row['BULAN']}")
    
    # Add district
    if pd.notna(row.get('KECAMATAN')):
        district = str(row['KECAMATAN']).strip()[:15]
        if district and district != 'nan':
            items.add(f"District_{district}")
    
    # Add age group (if available)
    if pd.notna(row.get('UMUR')):
        try:
            age = int(float(row['UMUR']))
            if age < 5:
                items.add("AgeGroup_0-4")
            elif age < 15:
                items.add("AgeGroup_5-14")
            elif age < 25:
                items.add("AgeGroup_15-24")
            elif age < 45:
                items.add("AgeGroup_25-44")
            else:
                items.add("AgeGroup_45+")
        except:
            pass
    
    if len(items) > 0:
        transactions.append(items)

print(f"\nTotal transactions: {len(transactions)}")

# Find frequent itemsets (support >= 2%)
min_support = 0.02
item_support = defaultdict(int)

for transaction in transactions:
    for item in transaction:
        item_support[item] += 1

frequent_items = {item: count for item, count in item_support.items() 
                 if count / len(transactions) >= min_support}

print(f"\nFrequent items (support >= {min_support*100}%):")
for item, count in sorted(frequent_items.items(), key=lambda x: x[1], reverse=True)[:15]:
    support = count / len(transactions) * 100
    print(f"  {item}: {support:.1f}% ({count} cases)")

# Find association rules
print(f"\nAssociation Rules (confidence >= 50%):")
rules = []
for item1 in frequent_items:
    for item2 in frequent_items:
        if item1 != item2:
            # Count co-occurrences
            co_occur = sum(1 for t in transactions if item1 in t and item2 in t)
            item1_count = frequent_items[item1]
            
            if item1_count > 0:
                confidence = co_occur / item1_count
                if confidence >= 0.5:
                    rules.append({
                        'antecedent': item1,
                        'consequent': item2,
                        'confidence': confidence,
                        'support': co_occur / len(transactions)
                    })

# Sort by confidence
rules.sort(key=lambda x: x['confidence'], reverse=True)
for rule in rules[:10]:
    print(f"  {rule['antecedent']} => {rule['consequent']}: {rule['confidence']*100:.1f}% confidence")

# ============================================================
# K-MEANS CLUSTERING
# ============================================================
print(f"\n" + "=" * 70)
print("K-MEANS CLUSTERING - HOTSPOT IDENTIFICATION")
print("=" * 70)

# Prepare features for clustering
month_map = {month: i for i, month in enumerate(valid_months)}
X_data = []
district_labels = []

for idx, row in df_clean.iterrows():
    try:
        month_num = month_map.get(str(row.get('BULAN', '')), 0)
        
        # Get district
        district = str(row.get('KECAMATAN', 'Unknown')).strip()
        
        # Create feature vector: [month, week, district_hash]
        week = row.get('MINGGU_KE', 1)
        try:
            week = int(float(week)) if pd.notna(week) else 1
        except:
            week = 1
        
        district_hash = hash(district) % 100
        
        X_data.append([month_num, week, district_hash])
        district_labels.append(district)
    except:
        continue

if X_data:
    X = np.array(X_data)
    
    # Standardize features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Apply K-Means clustering
    n_clusters = 5
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    clusters = kmeans.fit_predict(X_scaled)
    
    # Analyze clusters
    cluster_info = defaultdict(lambda: {'count': 0, 'districts': set()})
    
    for i, cluster_id in enumerate(clusters):
        cluster_info[cluster_id]['count'] += 1
        if i < len(district_labels):
            cluster_info[cluster_id]['districts'].add(district_labels[i])
    
    print(f"\nIdentified {n_clusters} hotspot clusters:")
    
    # Sort clusters by size
    sorted_clusters = sorted(cluster_info.items(), key=lambda x: x[1]['count'], reverse=True)
    
    for cluster_id, info in sorted_clusters:
        risk_level = ['Critical', 'High', 'Medium', 'Low', 'Very Low'][cluster_id]
        print(f"\n  Cluster {cluster_id} ({risk_level} Risk):")
        print(f"    Cases: {info['count']}")
        print(f"    Districts: {', '.join(sorted(list(info['districts'])[:5]))}")

# Save results
results = {
    'total_cases': len(df_clean),
    'extraction_date': datetime.now().isoformat(),
    'monthly_distribution': df_clean['BULAN'].value_counts().to_dict(),
    'district_distribution': df_clean['KECAMATAN'].value_counts().head(10).to_dict() if 'KECAMATAN' in df_clean.columns else {},
    'frequent_items': {k: v for k, v in frequent_items.items()},
    'association_rules': [
        {
            'antecedent': r['antecedent'],
            'consequent': r['consequent'],
            'confidence': float(r['confidence']),
            'support': float(r['support'])
        } for r in rules[:10]
    ],
    'clustering': {
        'n_clusters': n_clusters,
        'cluster_distribution': {str(k): v['count'] for k, v in cluster_info.items()}
    }
}

with open('/home/ubuntu/dbd-map-app/data/jepara-analysis.json', 'w') as f:
    json.dump(results, f, indent=2)

print(f"\n" + "=" * 70)
print("Analysis saved to: /home/ubuntu/dbd-map-app/data/jepara-analysis.json")
print("=" * 70)
