#!/usr/bin/env python3
"""
Generate risk assessment data using K-Means clustering and Apriori analysis
for all regencies in Jepara based on DBD case data.
"""

import json
import mysql.connector
from datetime import datetime
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
import numpy as np
from decimal import Decimal

# Database connection
config = {
    'user': 'root',
    'password': '',
    'host': 'localhost',
    'database': 'TtfpsbdmeYvejEanLXGHQZ',
}

def get_regency_case_stats():
    """Get case statistics per regency."""
    conn = mysql.connector.connect(**config)
    cursor = conn.cursor(dictionary=True)
    
    query = """
    SELECT 
        r.id,
        r.name,
        r.latitude,
        r.longitude,
        COUNT(DISTINCT dc.id) as cases_count,
        SUM(dc.casesCount) as total_cases,
        SUM(dc.deathsCount) as total_deaths,
        COUNT(DISTINCT MONTH(dc.reportDate)) as affected_months,
        AVG(CASE WHEN dc.severity = 'critical' THEN 4 
                 WHEN dc.severity = 'high' THEN 3 
                 WHEN dc.severity = 'medium' THEN 2 
                 ELSE 1 END) as avg_severity
    FROM regencies r
    LEFT JOIN dbd_cases dc ON r.id = dc.regencyId
    GROUP BY r.id, r.name, r.latitude, r.longitude
    ORDER BY r.id
    """
    
    cursor.execute(query)
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return results

def perform_kmeans_clustering(regency_stats):
    """Perform K-Means clustering on regency data."""
    if not regency_stats:
        return [], []
    
    # Prepare data for clustering
    features = []
    regency_ids = []
    
    for stat in regency_stats:
        total_cases = stat['total_cases'] or 0
        total_deaths = stat['total_deaths'] or 0
        affected_months = stat['affected_months'] or 0
        avg_severity = stat['avg_severity'] or 0
        
        features.append([
            total_cases,
            total_deaths,
            affected_months,
            avg_severity
        ])
        regency_ids.append(stat['id'])
    
    if len(features) < 2:
        # If only 1 regency, assign to cluster 0
        return regency_ids, [0] * len(regency_ids)
    
    # Normalize features
    scaler = StandardScaler()
    features_scaled = scaler.fit_transform(features)
    
    # Perform K-Means with 5 clusters (very_low, low, medium, high, critical)
    kmeans = KMeans(n_clusters=min(5, len(features)), random_state=42, n_init=10)
    clusters = kmeans.fit_predict(features_scaled)
    
    return regency_ids, clusters.tolist()

def get_apriori_items(regency_id):
    """Get frequent items (months with high cases) for a regency."""
    conn = mysql.connector.connect(**config)
    cursor = conn.cursor(dictionary=True)
    
    query = """
    SELECT 
        MONTH(dc.reportDate) as month,
        MONTHNAME(dc.reportDate) as month_name,
        SUM(dc.casesCount) as cases
    FROM dbd_cases dc
    WHERE dc.regencyId = %s
    GROUP BY MONTH(dc.reportDate), MONTHNAME(dc.reportDate)
    HAVING SUM(dc.casesCount) > 5
    ORDER BY cases DESC
    LIMIT 3
    """
    
    cursor.execute(query, (regency_id,))
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    
    return [f"{r['month_name']}" for r in results]

def calculate_risk_score(total_cases, total_deaths, affected_months, avg_severity):
    """Calculate risk score (0-100)."""
    # Weighted scoring
    case_score = min(total_cases / 10, 30)  # Max 30 points
    death_score = min(total_deaths * 2, 20)  # Max 20 points
    month_score = min(affected_months * 8, 30)  # Max 30 points
    severity_score = min(avg_severity * 5, 20)  # Max 20 points
    
    return min(100, case_score + death_score + month_score + severity_score)

def map_cluster_to_risk_level(cluster_id, total_clusters):
    """Map K-Means cluster to risk level."""
    # Sort clusters by risk (assuming cluster centers are sorted)
    risk_levels = ["very_low", "low", "medium", "high", "critical"]
    
    if total_clusters == 1:
        return "medium"
    
    # Reverse mapping: higher cluster ID = higher risk
    idx = min(cluster_id, len(risk_levels) - 1)
    return risk_levels[idx]

def generate_risk_assessments():
    """Generate and store risk assessments in database."""
    print("Fetching regency case statistics...")
    regency_stats = get_regency_case_stats()
    
    if not regency_stats:
        print("No regency data found!")
        return
    
    print(f"Found {len(regency_stats)} regencies")
    
    print("Performing K-Means clustering...")
    regency_ids, clusters = perform_kmeans_clustering(regency_stats)
    
    # Create mapping
    cluster_map = dict(zip(regency_ids, clusters))
    
    # Insert risk assessments
    conn = mysql.connector.connect(**config)
    cursor = conn.cursor()
    
    # Clear existing assessments
    cursor.execute("DELETE FROM risk_assessments")
    
    for stat in regency_stats:
        regency_id = stat['id']
        cluster_id = cluster_map.get(regency_id, 0)
        
        total_cases = stat['total_cases'] or 0
        total_deaths = stat['total_deaths'] or 0
        affected_months = stat['affected_months'] or 0
        avg_severity = stat['avg_severity'] or 0
        
        # Calculate risk score
        risk_score = calculate_risk_score(total_cases, total_deaths, affected_months, avg_severity)
        
        # Map to risk level
        risk_level = map_cluster_to_risk_level(cluster_id, len(set(clusters)))
        
        # Get frequent items
        frequent_items = get_apriori_items(regency_id)
        
        # Determine trend (simple heuristic)
        if total_cases > 20:
            trend = "increasing"
        elif total_cases > 10:
            trend = "stable"
        else:
            trend = "decreasing"
        
        insert_query = """
        INSERT INTO risk_assessments (
            regencyId, regencyName, riskCluster, riskLevel, riskScore,
            casesCount, deathsCount, affectedAreas, frequentItems, predictedTrend
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(insert_query, (
            regency_id,
            stat['name'],
            cluster_id,
            risk_level,
            Decimal(str(risk_score)),
            total_cases,
            total_deaths,
            stat['cases_count'] or 0,
            json.dumps(frequent_items),
            trend
        ))
    
    conn.commit()
    cursor.close()
    conn.close()
    
    print(f"✅ Risk assessments generated for {len(regency_stats)} regencies")
    print(f"Clusters used: {len(set(clusters))}")

if __name__ == "__main__":
    generate_risk_assessments()
