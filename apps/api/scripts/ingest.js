"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const prisma = new client_1.PrismaClient();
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
    const invoices = JSON.parse(rawData);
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
            const categoryMap = new Map();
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
        }
        catch (error) {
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
