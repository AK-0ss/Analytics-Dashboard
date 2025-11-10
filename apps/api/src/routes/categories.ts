import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/spend', async (req, res) => {
  try {
    const categorySpend = await prisma.$queryRaw<Array<{
      category_id: string | null;
      category_name: string | null;
      total_spend: bigint;
    }>>`
      SELECT 
        c.id as category_id,
        COALESCE(c.name, 'Uncategorized') as category_name,
        COALESCE(SUM(li.total), 0)::bigint as total_spend
      FROM "LineItem" li
      LEFT JOIN categories c ON li."categoryId" = c.id
      GROUP BY c.id, c.name
      ORDER BY total_spend DESC
    `;

    const formatted = categorySpend.map(c => ({
      categoryId: c.category_id,
      categoryName: c.category_name || 'Uncategorized',
      totalSpend: Number(c.total_spend),
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Category spend error:', error);
    res.status(500).json({ error: 'Failed to fetch category spend' });
  }
});

export { router as categoriesRouter };
