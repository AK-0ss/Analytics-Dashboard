import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate as string) : new Date();
    const end = endDate ? new Date(endDate as string) : new Date(new Date().setMonth(new Date().getMonth() + 3));

    const cashOutflow = await prisma.$queryRaw<Array<{
      due_month: string;
      expected_outflow: bigint;
      invoice_count: bigint;
    }>>`
      SELECT 
        TO_CHAR(i.date, 'YYYY-MM') as due_month,
        COALESCE(SUM(i.total - COALESCE(paid.total_paid, 0)), 0)::bigint as expected_outflow,
        COUNT(*)::bigint as invoice_count
      FROM "Invoice" i
      LEFT JOIN (
        SELECT "invoiceId" as invoice_id, SUM(amount) as total_paid
        FROM "Payment"
        GROUP BY "invoiceId"
      ) paid ON i.id = paid.invoice_id
      WHERE i.date >= ${start} 
        AND i.date <= ${end}
        AND i.status != 'paid'
      GROUP BY TO_CHAR(i.date, 'YYYY-MM')
      ORDER BY due_month ASC
    `;

    const formatted = cashOutflow.map(c => ({
      month: c.due_month,
      expectedOutflow: Number(c.expected_outflow),
      invoiceCount: Number(c.invoice_count),
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Cash outflow error:', error);
    res.status(500).json({ error: 'Failed to fetch cash outflow' });
  }
});

export { router as cashFlowRouter };
