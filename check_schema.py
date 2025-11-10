import psycopg
import os

# Get database URL from environment or use default
database_url = "postgresql://postgres:Aniruddh%40123@127.0.0.1:5432/analytics_db"

try:
    conn = psycopg.connect(database_url)
    cursor = conn.cursor()
    
    # Get all tables
    cursor.execute("""
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name
    """)
    
    tables = cursor.fetchall()
    print("Tables in database:")
    for table in tables:
        print(f"- {table[0]}")
        
        # Get columns for this table
        cursor.execute("""
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = %s 
            ORDER BY ordinal_position
        """, (table[0],))
        
        columns = cursor.fetchall()
        for column in columns:
            print(f"  - {column[0]} ({column[1]})")
        print()
    
    cursor.close()
    conn.close()
    
except Exception as e:
    print(f"Error: {e}")