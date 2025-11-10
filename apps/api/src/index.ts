import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { statsRouter } from './routes/stats';
import { invoicesRouter } from './routes/invoices';
import { vendorsRouter } from './routes/vendors';
import { categoriesRouter } from './routes/categories';
import { cashFlowRouter } from './routes/cash-flow';
import { chatRouter } from './routes/chat';

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN,
  credentials: true
}));
app.use(express.json());

app.use('/api/stats', statsRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/vendors', vendorsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/cash-outflow', cashFlowRouter);
app.use('/api/chat', chatRouter);

// Simple health check at root
app.get('/', (req, res) => {
  res.json({ status: 'healthy', service: 'API', version: '1.0.0' });
});

// Export the app for serverless (Vercel) environments
export default app;

// Only start a local server when not running on Vercel
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API server running on port ${port}`);
  });
}
