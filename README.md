# 🧠 Analytics Dashboard + Chat with Data

A production-grade full-stack web application featuring an interactive analytics dashboard and AI-powered "Chat with Data" functionality.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        MONOREPO                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  apps/web (Next.js 14)                                       │
│  ├─ Dashboard with Charts & Analytics                        │
│  └─ Chat with Data Interface                                 │
│                                                               │
│  apps/api (Express + Prisma)                                 │
│  ├─ REST API Endpoints                                       │
│  └─ PostgreSQL Integration                                   │
│                                                               │
│  apps/vanna (FastAPI + Groq)                                 │
│  ├─ Natural Language → SQL                                   │
│  └─ Query Execution & Results                                │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    PostgreSQL Database
                  (Single Source of Truth)
```

## 📦 Tech Stack

### Frontend (apps/web)
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** TailwindCSS + shadcn/ui
- **Charts:** Chart.js + react-chartjs-2
- **State:** SWR for data fetching
- **Icons:** Lucide React

### Backend API (apps/api)
- **Runtime:** Node.js + TypeScript
- **Framework:** Express.js
- **ORM:** Prisma
- **Database:** PostgreSQL
- **Validation:** Built-in Express validators

### AI Layer (apps/vanna)
- **Language:** Python 3.11
- **Framework:** FastAPI
- **LLM:** Groq API (llama-3.3-70b-versatile)
- **Database:** psycopg (PostgreSQL connector)
- **HTTP Client:** httpx

### Infrastructure
- **Containerization:** Docker + Docker Compose
- **Package Manager:** pnpm (workspaces)
- **Deployment:** Vercel (frontend/API), Render/Railway (Vanna AI)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and pnpm
- Python 3.11+
- Docker & Docker Compose (optional)
- PostgreSQL 15+ (or use Docker)
- Groq API Key ([Get one here](https://console.groq.com))

### 1. Clone and Install

```bash
# Install pnpm if you don't have it
npm install -g pnpm

# Install dependencies
pnpm install

# Install Python dependencies for Vanna
cd apps/vanna
pip install -r requirements.txt
cd ../..
```

### 2. Environment Setup

Create `.env` files for each app:

**Root `.env`:**
```bash
cp .env.example .env
# Edit with your values
```

**apps/api/.env:**
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/analytics_db
PORT=4000
FRONTEND_ORIGIN=http://localhost:3000
VANNA_API_BASE_URL=http://localhost:8000
```

**apps/web/.env.local:**
```env
NEXT_PUBLIC_API_BASE=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**apps/vanna/.env:**
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/analytics_db
GROQ_API_KEY=your-groq-api-key-here
GROQ_API_URL=https://api.groq.com/openai/v1/chat/completions
PORT=8000
```

### 3. Database Setup

#### Option A: Using Docker

```bash
# Start PostgreSQL with Docker Compose
pnpm docker:up

# Wait for PostgreSQL to be ready (check logs)
docker logs analytics-postgres
```

#### Option B: Local PostgreSQL

```bash
# Create database
createdb analytics_db

# Or using psql
psql -U postgres -c "CREATE DATABASE analytics_db;"
```

### 4. Run Migrations

```bash
cd apps/api
pnpm prisma:generate
pnpm prisma:migrate
cd ../..
```

### 5. Ingest Sample Data

Place your `Analytics_Test_Data.json` in the project root, then:

```bash
pnpm ingest
```

This will normalize and load all invoice data into PostgreSQL.

### 6. Start Development Servers

**Terminal 1 - API:**
```bash
pnpm dev:api
```

**Terminal 2 - Frontend:**
```bash
pnpm dev:web
```

**Terminal 3 - Vanna AI:**
```bash
pnpm dev:vanna
```

Or run all together:
```bash
pnpm dev
```

### 7. Access the Application

- **Frontend:** http://localhost:3000
- **API:** http://localhost:4000
- **Vanna AI:** http://localhost:8000
- **Prisma Studio:** `pnpm prisma:studio`

## 📊 Database Schema

### Tables

1. **vendors** - Vendor information
2. **customers** - Customer information  
3. **categories** - Line item categories
4. **invoices** - Main invoice data with relationships
5. **line_items** - Individual invoice line items
6. **payments** - Payment records

### Relationships

```
vendors (1) ─────── (N) invoices
customers (1) ───── (N) invoices
invoices (1) ────── (N) line_items
invoices (1) ────── (N) payments
categories (1) ──── (N) line_items
```

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Overview statistics (YTD) |
| `/api/invoices` | GET | Paginated invoice list with search |
| `/api/invoices/trends` | GET | Monthly invoice trends |
| `/api/vendors/top10` | GET | Top 10 vendors by spend |
| `/api/categories/spend` | GET | Spend grouped by category |
| `/api/cash-outflow` | GET | Expected cash outflow forecast |
| `/api/chat-with-data` | POST | Natural language query processing |

## 🤖 Chat with Data Usage

Ask questions in natural language:

- "Show me top 5 vendors by total spend"
- "What are the pending invoices?"
- "Calculate total invoices per month this year"
- "Which category has the highest spending?"
- "List all invoices over $10,000"

The system will:
1. Generate SQL using Groq LLM
2. Execute safely (read-only)
3. Return formatted results
4. Display SQL + data table

## 🐳 Docker Deployment

### Build and Run All Services

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Individual Service Builds

```bash
# Build API
docker build -t analytics-api ./apps/api

# Build Web
docker build -t analytics-web ./apps/web

# Build Vanna
docker build -t analytics-vanna ./apps/vanna
```

## ☁️ Production Deployment

### Frontend (Vercel)

1. Push code to GitHub
2. Import project in Vercel
3. Set build settings:
   - **Framework:** Next.js
   - **Root Directory:** `apps/web`
   - **Build Command:** `cd ../.. && pnpm install && pnpm build:web`
4. Add environment variables:
   ```
   NEXT_PUBLIC_API_BASE=https://your-api.vercel.app
   NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
   ```
5. Deploy

### Backend API (Vercel/Render)

**Vercel:**
1. Create new project
2. Set root directory: `apps/api`
3. Add environment variables (including DATABASE_URL from Neon/Supabase)
4. Deploy

**Render:**
1. Create new Web Service
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Add environment variables
5. Deploy

### Vanna AI (Render/Railway/Fly.io)

**Render:**
1. Create new Web Service
2. Select Docker environment
3. Dockerfile path: `apps/vanna/Dockerfile`
4. Add environment variables (including GROQ_API_KEY)
5. Deploy

**Railway:**
```bash
cd apps/vanna
railway login
railway init
railway up
```

**Fly.io:**
```bash
cd apps/vanna
fly launch
fly secrets set GROQ_API_KEY=your-key-here
fly deploy
```

### Database (Neon/Supabase/Render)

**Neon (Recommended):**
1. Create account at [neon.tech](https://neon.tech)
2. Create new project
3. Copy connection string
4. Update DATABASE_URL in all services
5. Run migrations: `pnpm prisma:migrate`

**Supabase:**
1. Create project at [supabase.com](https://supabase.com)
2. Get connection string from Settings → Database
3. Enable pooling for better performance
4. Update all services with new URL

## 📝 Development Scripts

```bash
# Root commands
pnpm dev              # Run all services concurrently
pnpm build            # Build all apps
pnpm docker:up        # Start Docker services
pnpm docker:down      # Stop Docker services

# API commands
pnpm dev:api          # Run API in dev mode
pnpm build:api        # Build API
pnpm prisma:generate  # Generate Prisma client
pnpm prisma:migrate   # Run migrations
pnpm prisma:studio    # Open Prisma Studio
pnpm ingest          # Ingest sample data

# Frontend commands
pnpm dev:web          # Run Next.js dev server
pnpm build:web        # Build Next.js app

# Vanna commands
pnpm dev:vanna        # Run FastAPI dev server
```

## 🧪 Testing

### API Testing

```bash
# Test stats endpoint
curl http://localhost:4000/api/stats

# Test invoices
curl "http://localhost:4000/api/invoices?limit=5"

# Test chat
curl -X POST http://localhost:4000/api/chat-with-data \
  -H "Content-Type: application/json" \
  -d '{"query":"Show top 5 vendors"}'
```

### Vanna AI Testing

```bash
curl -X POST http://localhost:8000/generate-sql \
  -H "Content-Type: application/json" \
  -d '{"query":"What are the top 5 vendors by total spend?"}'
```

## 🔒 Security Notes

- All SQL queries are validated for safety (no INSERT/UPDATE/DELETE)
- Results are limited to 200 rows maximum
- CORS is configured for specific origins
- API keys should be stored in environment variables
- Use SSL/TLS for production database connections
- Enable rate limiting in production

## 🎨 Customization

### Adding New Charts

Edit `apps/web/src/app/page.tsx` and use Chart.js components:

```tsx
import { Bar } from 'react-chartjs-2'

<Bar data={myData} options={myOptions} />
```

### Adding New API Endpoints

1. Create route in `apps/api/src/routes/`
2. Register in `apps/api/src/index.ts`
3. Add to `apps/web/src/lib/api.ts`

### Customizing Schema

Edit `apps/api/prisma/schema.prisma` and run:

```bash
pnpm prisma:migrate
```

## 🐛 Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
docker ps

# Check connection string format
# Should be: postgresql://user:password@host:port/database
```

### Prisma Issues

```bash
# Regenerate client
cd apps/api
pnpm prisma:generate

# Reset database (WARNING: deletes all data)
pnpm prisma migrate reset
```

### Frontend Build Errors

```bash
# Clear Next.js cache
cd apps/web
rm -rf .next
pnpm build
```

### Vanna AI Not Responding

- Verify GROQ_API_KEY is set correctly
- Check API quota limits
- Ensure DATABASE_URL uses `postgresql+psycopg://` format

## 📄 License

MIT License - feel free to use for commercial projects

## 🤝 Contributing

Contributions welcome! Please open an issue or PR.

## 📧 Support

For issues or questions, please open a GitHub issue.

---

**Built with ❤️ using Next.js, Express, FastAPI, and Groq AI**
