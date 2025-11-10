import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const {
      page = '1',
      limit = '10',
      search = '',
      sortBy = 'issueDate',
      sortOrder = 'desc',
      status,
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = {};

    if (search) {
      where.OR = [
        { number: { contains: search as string, mode: 'insensitive' } },
        { vendor: { name: { contains: search as string, mode: 'insensitive' } } },
      ];
    }

    if (status) {
      where.status = status;
    }

    // Build order by
    const orderBy: any = {};
    // Map sortBy to actual field names
    if (sortBy === 'issueDate') {
      orderBy['date'] = sortOrder;
    } else if (sortBy === 'invoiceNumber') {
      orderBy['number'] = sortOrder;
    } else {
      orderBy[sortBy as string] = sortOrder;
    }

    // Fetch invoices
    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          vendor: true,
          customer: true,
          payments: true,
        },
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.invoice.count({ where }),
    ]);

    res.json({
      invoices,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Invoices error:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

// Invoice trends endpoint
router.get('/trends', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate as string) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate as string) : new Date();

    const trends = await prisma.$queryRaw<Array<{
      month: string;
      count: bigint;
      total_spend: bigint;
    }>>`
      SELECT 
        TO_CHAR(date, 'YYYY-MM') as month,
        COUNT(*)::bigint as count,
        COALESCE(SUM(total), 0)::bigint as total_spend
      FROM "Invoice"
      WHERE date >= ${start} AND date <= ${end}
      GROUP BY TO_CHAR(date, 'YYYY-MM')
      ORDER BY month ASC
    `;

    const formatted = trends.map(t => ({
      month: t.month,
      count: Number(t.count),
      totalSpend: Number(t.total_spend),
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Invoice trends error:', error);
    res.status(500).json({ error: 'Failed to fetch invoice trends' });
  }
});

export { router as invoicesRouter };
