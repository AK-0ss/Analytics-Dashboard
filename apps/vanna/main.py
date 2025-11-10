import os
import re
import httpx
import asyncpg
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json
from datetime import datetime

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@127.0.0.1:5432/analytics_db")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = os.getenv("GROQ_API_URL", "https://api.groq.com/openai/v1/chat/completions")

# Database connection pool
pool = None

# Pydantic models
class SQLQueryRequest(BaseModel):
    query: str

class SQLQueryResponse(BaseModel):
    sql: str
    results: Optional[list] = None

# Database schema context
SCHEMA_CONTEXT = """
Database Schema:

IMPORTANT: PostgreSQL is case-sensitive for column names. When column names contain uppercase letters, they MUST be quoted with double quotes.

Table: vendors
Columns:
- id (TEXT, PK)
- name (TEXT)
- email (TEXT)
- phone (TEXT)
- address (JSON)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)

Table: customers
Columns:
- id (TEXT, PK)
- name (TEXT)
- email (TEXT)
- phone (TEXT)
- address (JSON)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)

Table: categories
Columns:
- id (TEXT, PK)
- name (TEXT)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)

Table: Invoice
Columns:
- id (TEXT, PK)
- number (TEXT)
- "vendorId" (TEXT, FK -> vendors.id)
- "customerId" (TEXT, FK -> customers.id)
- date (TIMESTAMP)
- "dueDate" (TIMESTAMP)
- status (TEXT)
- total (FLOAT)
- currency (TEXT)
- notes (TEXT)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)

Table: LineItem
Columns:
- id (TEXT, PK)
- "invoiceId" (TEXT, FK -> Invoice.id)
- "categoryId" (TEXT, FK -> categories.id)
- description (TEXT)
- quantity (FLOAT)
- "unitPrice" (FLOAT)
- total (FLOAT)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)

Table: Payment
Columns:
- id (TEXT, PK)
- "invoiceId" (TEXT, FK -> Invoice.id)
- amount (FLOAT)
- date (TIMESTAMP)
- method (TEXT)
- status (TEXT)
- "createdAt" (TIMESTAMP)
- "updatedAt" (TIMESTAMP)
"""

async def generate_sql_with_groq(user_query: str) -> str:
    """Generate SQL using Groq LLM"""
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured")
    
    prompt = f"""You are a SQL expert. Convert the following natural language query into a valid PostgreSQL SQL query.

{SCHEMA_CONTEXT}

User Query: {user_query}

CRITICAL REQUIREMENTS:
- You MUST use the following table names:
  - For lowercase tables: vendors, customers, categories
  - For mixed-case tables: "Invoice", "LineItem", "Payment"
- You MUST use double quotes for the mixed-case table names as shown above.
- Use ONLY the exact column names specified in the schema.
- Return ONLY the SQL query, no explanations.
- Use proper JOINs and WHERE clauses, but only join tables when absolutely necessary to answer the question.
- Limit results to 200 rows maximum.
- Use meaningful column aliases.
- Handle NULL values appropriately.
- Use aggregate functions where needed.

SQL Query:"""

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": "You are a SQL expert. Generate only valid PostgreSQL queries."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.1,
                    "max_tokens": 500,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            
            data = response.json()
            sql = data["choices"][0]["message"]["content"].strip()
            
            print(f"Generated SQL: {sql}")  # Debug log
            
            # Clean up the SQL (remove markdown code blocks if present)
            sql = re.sub(r'^```sql\s*', '', sql, flags=re.MULTILINE)
            sql = re.sub(r'^```\s*', '', sql, flags=re.MULTILINE)
            sql = sql.strip()
            
            return sql
            
        except httpx.HTTPStatusError as e:
            status = e.response.status_code if hasattr(e, "response") and e.response is not None else 500
            # Provide a clearer message for unauthorized errors
            if status == 401:
                raise HTTPException(status_code=401, detail="Groq unauthorized: invalid or missing GROQ_API_KEY")
            detail = e.response.text if hasattr(e, "response") and e.response is not None else str(e)
            raise HTTPException(status_code=status, detail=f"Groq API error: {detail}")
        except httpx.RequestError as e:
            # Network/transport errors
            raise HTTPException(status_code=502, detail=f"Groq network error: {str(e)}")

async def execute_sql(sql: str):
    """Execute SQL query and return results"""
    global pool
    if not pool:
        pool = await asyncpg.create_pool(DATABASE_URL)
    
    try:
        print(f"Executing SQL: {repr(sql)}")  # Add repr for detailed logging
        async with pool.acquire() as conn:
            # For SELECT queries, fetch results
            if sql.strip().upper().startswith('SELECT'):
                results = await conn.fetch(sql)
                return [dict(row) for row in results]
            else:
                # For non-SELECT queries, just execute
                await conn.execute(sql)
                return [{"status": "success", "message": "Query executed successfully"}]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.on_event("startup")
async def startup():
    """Initialize database connection pool"""
    global pool
    try:
        pool = await asyncpg.create_pool(DATABASE_URL)
        print(f"Database connected successfully")
        print(f"Vanna AI service starting on port 8004...")
    except Exception as e:
        print(f"Failed to connect to database: {e}")
        raise

@app.on_event("shutdown")
async def shutdown():
    """Close database connection pool"""
    global pool
    if pool:
        await pool.close()

@app.get("/")
async def root():
    """Health check endpoint"""
    return {"status": "healthy", "service": "Vanna AI", "version": "1.0.0"}

@app.post("/generate-sql", response_model=SQLQueryResponse)
async def generate_sql(request: SQLQueryRequest):
    """Generate SQL from natural language query"""
    try:
        # Generate SQL using Groq
        sql = await generate_sql_with_groq(request.query)
        
        # Execute the SQL query
        results = await execute_sql(sql)
        
        return SQLQueryResponse(sql=sql, results=results)
        
    except HTTPException as e:
        # Propagate the exact status and message from downstream errors (e.g., Groq)
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {str(e)}")

@app.post("/test-connection")
async def test_connection():
    """Test database connection"""
    try:
        global pool
        if not pool:
            pool = await asyncpg.create_pool(DATABASE_URL)
        
        async with pool.acquire() as conn:
            result = await conn.fetchval("SELECT 1")
            return {"status": "success", "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Connection failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
