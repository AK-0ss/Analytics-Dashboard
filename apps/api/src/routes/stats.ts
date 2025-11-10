import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    // Total invoices (YTD)
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const totalInvoices = await prisma.invoice.count({
      where: {
        date: {
          gte: yearStart,
        },
      },
    });

    // Total spend (YTD)
    const totalSpendResult = await prisma.$queryRaw<[{ total: bigint | null }]> `
      SELECT COALESCE(SUM(total), 0)::numeric as total
      FROM "Invoice"
      WHERE date >= ${yearStart}
    `;
    const totalSpend = Number(totalSpendResult[0]?.total || 0);

    // Documents uploaded (all time) - using notes field as proxy since no documentUrl field
    const documentsUploaded = await prisma.invoice.count({
      where: {
        notes: {
          not: null,
        },
      },
    });

    // Average invoice value (YTD)
    const avgInvoiceResult = await prisma.$queryRaw<[{ avg: bigint | null }]> `
      SELECT COALESCE(AVG(total), 0)::numeric as avg
      FROM "Invoice"
      WHERE date >= ${yearStart}
    `;
    const averageInvoiceValue = Number(avgInvoiceResult[0]?.avg || 0);

    res.json({
      totalSpend: totalSpend.toFixed(2),
      totalInvoices,
      documentsUploaded,
      averageInvoiceValue: averageInvoiceValue.toFixed(2),
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export { router as statsRouter };
