# 📚 Complete Setup Guide

This guide will walk you through setting up the entire application from scratch.

## 🎯 Prerequisites Checklist

- [ ] Node.js 18+ installed (`node --version`)
- [ ] pnpm installed (`npm install -g pnpm`)
- [ ] Python 3.11+ installed (`python --version`)
- [ ] Docker installed (optional but recommended)
- [ ] Groq API key obtained from https://console.groq.com
- [ ] Git installed for version control

## 📋 Step-by-Step Setup

### Step 1: Initial Setup

```bash
# Navigate to project directory
cd "Full Stack Web Application"

# Install Node.js dependencies
pnpm install

# Install Python dependencies
cd apps/vanna
pip install -r requirements.txt
cd ../..
```

### Step 2: Configure Environment Variables

#### 2.1 Create apps/api/.env

```bash
cd apps/api
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/analytics_db"
PORT=4000
FRONTEND_ORIGIN="http://localhost:3000"
VANNA_API_BASE_URL="http://localhost:8000"
```

#### 2.2 Create apps/web/.env.local

```bash
cd ../web
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_BASE=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### 2.3 Create apps/vanna/.env

```bash
cd ../vanna
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/analytics_db
GROQ_API_KEY=gsk_YOUR_KEY_HERE
GROQ_API_URL=https://api.groq.com/openai/v1/chat/completions
PORT=8000
```

### Step 3: Database Setup

#### Option A: Using Docker (Recommended)

```bash
# From project root
pnpm docker:up

# Wait 10 seconds for PostgreSQL to initialize
# Check if it's running:
docker ps
```

You should see `analytics-postgres` running.

#### Option B: Local PostgreSQL

If using local PostgreSQL:

```bash
# Create database
createdb analytics_db

# Or with psql
psql -U postgres
CREATE DATABASE analytics_db;
\q
```

### Step 4: Database Migration

```bash
cd apps/api

# Generate Prisma Client
pnpm prisma:generate

# Run migrations (creates all tables)
pnpm prisma:migrate

# You should see migrations applied successfully
```

If you encounter errors, ensure:
- PostgreSQL is running
- DATABASE_URL is correct
- Database `analytics_db` exists

### Step 5: Prepare Sample Data

Create `Analytics_Test_Data.json` in project root with your invoice data, or use the example:

```bash
# Copy example if you don't have data
cp Analytics_Test_Data.example.json Analytics_Test_Data.json
```

The JSON format should be:
```json
[
  {
    "invoice_number": "INV-001",
    "vendor": { "name": "Vendor Name", "email": "...", ... },
    "customer": { "name": "Customer Name", ... },
    "issue_date": "2024-01-01",
    "line_items": [...],
    "payments": [...]
  }
]
```

### Step 6: Ingest Data

```bash
# From project root
pnpm ingest

# You should see:
# 🚀 Starting data ingestion...
# ✅ Processed 10/100 invoices
# 🎉 Successfully processed X invoices!
```

Verify data was loaded:
```bash
pnpm prisma:studio
# Opens browser at http://localhost:5555
# Check tables have data
```

### Step 7: Start Development Servers

#### Option A: All at once (3 terminals)

**Terminal 1 - API:**
```bash
pnpm dev:api
# Should see: 🚀 API server running on port 4000
```

**Terminal 2 - Frontend:**
```bash
pnpm dev:web
# Should see: ▲ Next.js ready on http://localhost:3000
```

**Terminal 3 - Vanna AI:**
```bash
pnpm dev:vanna
# Should see: INFO: Uvicorn running on http://0.0.0.0:8000
```

#### Option B: Using Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Access services:
# Frontend: http://localhost:3000
# API: http://localhost:4000
# Vanna: http://localhost:8000
```

### Step 8: Verify Everything Works

#### 8.1 Test API

```bash
# Test stats endpoint
curl http://localhost:4000/api/stats

# Expected: JSON with totalSpend, totalInvoices, etc.
```

#### 8.2 Test Frontend

1. Open http://localhost:3000
2. You should see:
   - Dashboard with 4 stat cards
   - Charts with data
   - Invoice table with search

#### 8.3 Test Chat with Data

1. Go to http://localhost:3000/chat
2. Try query: "Show me top 5 vendors by total spend"
3. Should see:
   - Generated SQL query
   - Results table

#### 8.4 Test Vanna AI Directly

```bash
curl -X POST http://localhost:8000/generate-sql \
  -H "Content-Type: application/json" \
  -d '{"query":"What are the top 5 vendors?"}'

# Expected: JSON with sql and results
```

## 🔧 Troubleshooting

### Issue: "Cannot connect to database"

**Solution:**
```bash
# Check PostgreSQL is running
docker ps
# or
pg_isctl status

# Verify connection string
echo $DATABASE_URL

# Test connection
psql postgresql://postgres:postgres@localhost:5432/analytics_db
```

### Issue: "Prisma Client not found"

**Solution:**
```bash
cd apps/api
pnpm prisma:generate
cd ../..
```

### Issue: "Port already in use"

**Solution:**
```bash
# Find process using port
lsof -i :3000  # or :4000, :8000

# Kill process
kill -9 <PID>

# Or change port in .env files
```

### Issue: "Groq API error"

**Solution:**
- Verify GROQ_API_KEY is correct
- Check you have API credits
- Ensure key starts with `gsk_`
- Test with: `curl https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"`

### Issue: Frontend build errors

**Solution:**
```bash
cd apps/web
rm -rf .next node_modules
pnpm install
pnpm build
```

### Issue: Python dependencies fail

**Solution:**
```bash
cd apps/vanna

# Create virtual environment
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt
```

## 🚀 Next Steps

### 1. Customize the Dashboard

Edit `apps/web/src/app/page.tsx` to add/modify charts:

```tsx
import { Bar, Line, Pie } from 'react-chartjs-2'

// Add new chart
<Bar data={myData} options={myOptions} />
```

### 2. Add New API Endpoints

1. Create `apps/api/src/routes/my-route.ts`:
```ts
import { Router } from 'express'
const router = Router()

router.get('/', async (req, res) => {
  // Your logic
  res.json({ data: 'hello' })
})

export default router
```

2. Register in `apps/api/src/index.ts`:
```ts
import myRoute from './routes/my-route'
app.use('/api/my-route', myRoute)
```

### 3. Modify Database Schema

Edit `apps/api/prisma/schema.prisma`:

```prisma
model MyNewTable {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())
}
```

Run migration:
```bash
cd apps/api
pnpm prisma:migrate
```

### 4. Deploy to Production

See `README.md` for deployment instructions to:
- Vercel (Frontend + API)
- Render/Railway (Vanna AI)
- Neon/Supabase (Database)

## 📊 Sample Queries for Chat

Try these in the Chat interface:

1. "Show me all invoices over $10,000"
2. "What is the total revenue by month in 2024?"
3. "List the top 10 customers by total spend"
4. "Which vendors have pending invoices?"
5. "Calculate average invoice value per category"
6. "Show me invoices due in the next 30 days"
7. "What percentage of invoices are paid vs pending?"

## 🎓 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [FastAPI Documentation](https://fastapi.tiangolo.com)
- [Groq API Documentation](https://console.groq.com/docs)
- [Chart.js Documentation](https://www.chartjs.org/docs)

## 💡 Best Practices

1. **Environment Variables**: Never commit `.env` files
2. **Database Migrations**: Always test in dev before production
3. **API Security**: Enable rate limiting and authentication in production
4. **Error Handling**: Monitor logs and add proper error boundaries
5. **Performance**: Use database indexes for frequently queried columns

## 🔐 Security Checklist for Production

- [ ] Enable CORS with specific origins (not `*`)
- [ ] Use HTTPS/SSL for all connections
- [ ] Store API keys in environment variables
- [ ] Enable database connection pooling
- [ ] Add rate limiting to API endpoints
- [ ] Implement authentication/authorization
- [ ] Enable SQL query logging
- [ ] Set up monitoring and alerts
- [ ] Regular security audits
- [ ] Keep dependencies updated

## 📞 Support

If you encounter issues:

1. Check this guide's troubleshooting section
2. Review logs: `docker-compose logs -f`
3. Verify environment variables are set correctly
4. Test each service individually
5. Check GitHub issues or create a new one

---

**Happy Coding! 🎉**
