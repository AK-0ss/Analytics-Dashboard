import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/top10', async (req, res) => {
  try {
    const topVendors = await prisma.$queryRaw<Array<{
      vendor_id: string;
      vendor_name: string;
      total_spend: bigint;
      invoice_count: bigint;
    }>>`
      SELECT 
        v.id as vendor_id,
        v.name as vendor_name,
        COALESCE(SUM(i.total), 0)::bigint as total_spend,
        COUNT(i.id)::bigint as invoice_count
      FROM "vendors" v
      LEFT JOIN "Invoice" i ON v.id = i."vendorId"
      GROUP BY v.id, v.name
      ORDER BY total_spend DESC
      LIMIT 10
    `;

    const formatted = topVendors.map(v => ({
      vendorId: v.vendor_id,
      vendorName: v.vendor_name,
      totalSpend: Number(v.total_spend),
      invoiceCount: Number(v.invoice_count),
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Top vendors error:', error);
    res.status(500).json({ error: 'Failed to fetch top vendors' });
  }
});

export { router as vendorsRouter };
