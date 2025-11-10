import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface InvoiceData {
  invoice_number: string;
  vendor: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  customer: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  issue_date: string;
  due_date?: string;
  subtotal: number;
  tax_amount?: number;
  total_amount: number;
  status: string;
  document_url?: string;
  notes?: string;
  line_items: Array<{
    description: string;
    category?: string;
    quantity: number;
    unit_price: number;
    amount: number;
  }>;
  payments?: Array<{
    amount: number;
    payment_date: string;
    payment_method?: string;
    reference?: string;
    notes?: string;
  }>;
}

async function main() {
  console.log('🚀 Starting data ingestion...');

  // Read JSON file
  const dataPath = path.join(process.cwd(), '../../Analytics_Test_Data.json');
  
  if (!fs.existsSync(dataPath)) {
    console.error('❌ Analytics_Test_Data.json not found in root directory');
    console.log('Please place the file at:', path.resolve(dataPath));
    process.exit(1);
  }

  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const invoices: InvoiceData[] = JSON.parse(rawData);

  console.log(`📊 Found ${invoices.length} invoices to process`);

  let processedCount = 0;

  for (const invoiceData of invoices) {
    try {
      // Find or create vendor
      let vendor = await prisma.vendor.findFirst({
        where: { name: invoiceData.vendor.name },
      });
      if (!vendor) {
        vendor = await prisma.vendor.create({
          data: {
            name: invoiceData.vendor.name,
            email: invoiceData.vendor.email,
            phone: invoiceData.vendor.phone,
            address: invoiceData.vendor.address,
          },
        });
      }

      // Find or create customer
      let customer = await prisma.customer.findFirst({
        where: { name: invoiceData.customer.name },
      });
      if (!customer) {
        customer = await prisma.customer.create({
          data: {
            name: invoiceData.customer.name,
            email: invoiceData.customer.email,
            phone: invoiceData.customer.phone,
            address: invoiceData.customer.address,
          },
        });
      }

      // Create categories from line items
      const categoryMap = new Map<string, string>();
      for (const item of invoiceData.line_items) {
        if (item.category && !categoryMap.has(item.category)) {
          const category = await prisma.category.upsert({
            where: { name: item.category },
            update: {},
            create: { name: item.category },
          });
          categoryMap.set(item.category, category.id);
        }
      }

      // Create invoice with line items
      const invoice = await prisma.invoice.create({
        data: {
          number: invoiceData.invoice_number,
          vendorId: vendor.id,
          customerId: customer.id,
          date: new Date(invoiceData.issue_date),
          dueDate: invoiceData.due_date ? new Date(invoiceData.due_date) : new Date(invoiceData.issue_date),
          status: invoiceData.status,
          total: invoiceData.total_amount,
          currency: 'USD',
          notes: invoiceData.notes,
          lineItems: {
            create: invoiceData.line_items.map(item => ({
              description: item.description,
              categoryId: item.category ? categoryMap.get(item.category) : null,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              total: item.amount,
            })),
          },
          payments: invoiceData.payments ? {
            create: invoiceData.payments.map(payment => ({
              amount: payment.amount,
              date: new Date(payment.payment_date),
              method: payment.payment_method || 'Unknown',
              status: 'completed',
            })),
          } : undefined,
        },
      });

      processedCount++;
      if (processedCount % 10 === 0) {
        console.log(`✅ Processed ${processedCount}/${invoices.length} invoices`);
      }
    } catch (error: any) {
      console.error(`❌ Error processing invoice ${invoiceData.invoice_number}:`, error.message);
    }
  }

  console.log(`\n🎉 Successfully processed ${processedCount} invoices!`);
  console.log('\n📊 Database summary:');
  
  const stats = await Promise.all([
    prisma.vendor.count(),
    prisma.customer.count(),
    prisma.category.count(),
    prisma.invoice.count(),
    prisma.lineItem.count(),
    prisma.payment.count(),
  ]);

  console.log(`  - Vendors: ${stats[0]}`);
  console.log(`  - Customers: ${stats[1]}`);
  console.log(`  - Categories: ${stats[2]}`);
  console.log(`  - Invoices: ${stats[3]}`);
  console.log(`  - Line Items: ${stats[4]}`);
  console.log(`  - Payments: ${stats[5]}`);
}

main()
  .catch((e) => {
    console.error('Fatal error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
