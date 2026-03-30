import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcryptjs from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const passwordHash = await bcryptjs.hash("admin123!", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@businessapp.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@businessapp.com",
      passwordHash,
      role: "admin",
    },
  });
  console.log("Created admin user:", admin.email);

  // Create demo user
  const userHash = await bcryptjs.hash("user123!", 12);
  const user = await prisma.user.upsert({
    where: { email: "user@businessapp.com" },
    update: {},
    create: {
      name: "Demo User",
      email: "user@businessapp.com",
      passwordHash: userHash,
      role: "user",
    },
  });
  console.log("Created demo user:", user.email);

  // Create customers
  const customers = await Promise.all([
    prisma.customer.upsert({
      where: { email: "contact@acmecorp.com" },
      update: {},
      create: {
        name: "Acme Corporation",
        email: "contact@acmecorp.com",
        phone: "+1-555-0101",
        address: "123 Business Ave",
        city: "New York",
        state: "NY",
        zipCode: "10001",
      },
    }),
    prisma.customer.upsert({
      where: { email: "info@globex.com" },
      update: {},
      create: {
        name: "Globex Industries",
        email: "info@globex.com",
        phone: "+1-555-0102",
        address: "456 Commerce St",
        city: "Los Angeles",
        state: "CA",
        zipCode: "90001",
      },
    }),
    prisma.customer.upsert({
      where: { email: "hello@initech.com" },
      update: {},
      create: {
        name: "Initech LLC",
        email: "hello@initech.com",
        phone: "+1-555-0103",
        address: "789 Tech Blvd",
        city: "San Francisco",
        state: "CA",
        zipCode: "94102",
      },
    }),
    prisma.customer.upsert({
      where: { email: "sales@wayneent.com" },
      update: {},
      create: {
        name: "Wayne Enterprises",
        email: "sales@wayneent.com",
        phone: "+1-555-0104",
        address: "1 Wayne Tower",
        city: "Chicago",
        state: "IL",
        zipCode: "60601",
      },
    }),
  ]);
  console.log(`Created ${customers.length} customers`);

  // Create categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { name: "Electronics" },
      update: {},
      create: { name: "Electronics", description: "Electronic devices and components" },
    }),
    prisma.category.upsert({
      where: { name: "Office Supplies" },
      update: {},
      create: { name: "Office Supplies", description: "Stationery and office equipment" },
    }),
    prisma.category.upsert({
      where: { name: "Furniture" },
      update: {},
      create: { name: "Furniture", description: "Office furniture and fixtures" },
    }),
    prisma.category.upsert({
      where: { name: "Software" },
      update: {},
      create: { name: "Software", description: "Software licenses and subscriptions" },
    }),
  ]);
  console.log(`Created ${categories.length} categories`);

  // Create products
  const products = await Promise.all([
    prisma.product.upsert({
      where: { sku: "SKU-001001" },
      update: {},
      create: {
        name: "Laptop Pro 15",
        sku: "SKU-001001",
        description: "15-inch professional laptop",
        categoryId: categories[0].id,
        unitPrice: 1299.99,
        costPrice: 899.99,
        quantity: 50,
        reorderLevel: 10,
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-001002" },
      update: {},
      create: {
        name: "Wireless Mouse",
        sku: "SKU-001002",
        description: "Ergonomic wireless mouse",
        categoryId: categories[0].id,
        unitPrice: 49.99,
        costPrice: 22.50,
        quantity: 200,
        reorderLevel: 50,
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-002001" },
      update: {},
      create: {
        name: "A4 Paper (500 sheets)",
        sku: "SKU-002001",
        description: "Premium A4 copy paper",
        categoryId: categories[1].id,
        unitPrice: 12.99,
        costPrice: 7.50,
        quantity: 500,
        reorderLevel: 100,
        unit: "packs",
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-002002" },
      update: {},
      create: {
        name: "Ballpoint Pens (12 pack)",
        sku: "SKU-002002",
        description: "Blue ballpoint pens",
        categoryId: categories[1].id,
        unitPrice: 8.99,
        costPrice: 3.50,
        quantity: 300,
        reorderLevel: 50,
        unit: "packs",
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-003001" },
      update: {},
      create: {
        name: "Standing Desk",
        sku: "SKU-003001",
        description: "Electric height-adjustable desk",
        categoryId: categories[2].id,
        unitPrice: 599.99,
        costPrice: 350.00,
        quantity: 25,
        reorderLevel: 5,
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-003002" },
      update: {},
      create: {
        name: "Ergonomic Chair",
        sku: "SKU-003002",
        description: "Premium ergonomic office chair",
        categoryId: categories[2].id,
        unitPrice: 449.99,
        costPrice: 250.00,
        quantity: 8,
        reorderLevel: 10,
      },
    }),
    prisma.product.upsert({
      where: { sku: "SKU-004001" },
      update: {},
      create: {
        name: "Project Management Suite",
        sku: "SKU-004001",
        description: "Annual license - project management software",
        categoryId: categories[3].id,
        unitPrice: 199.99,
        costPrice: 50.00,
        quantity: 999,
        reorderLevel: 10,
        unit: "licenses",
      },
    }),
  ]);
  console.log(`Created ${products.length} products`);

  // Create invoices
  const now = new Date();
  const invoice1 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-000001",
      customerId: customers[0].id,
      userId: admin.id,
      status: "paid",
      issueDate: new Date(now.getFullYear(), now.getMonth() - 1, 15),
      dueDate: new Date(now.getFullYear(), now.getMonth(), 15),
      subtotal: 3899.97,
      taxRate: 0.08,
      taxAmount: 312.00,
      total: 4211.97,
      items: {
        create: [
          { description: "Laptop Pro 15", quantity: 3, unitPrice: 1299.99, total: 3899.97 },
        ],
      },
    },
  });

  const invoice2 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-000002",
      customerId: customers[1].id,
      userId: admin.id,
      status: "sent",
      issueDate: new Date(now.getFullYear(), now.getMonth(), 1),
      dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 1),
      subtotal: 1699.97,
      taxRate: 0.08,
      taxAmount: 136.00,
      total: 1835.97,
      items: {
        create: [
          { description: "Standing Desk", quantity: 2, unitPrice: 599.99, total: 1199.98 },
          { description: "Wireless Mouse", quantity: 10, unitPrice: 49.99, total: 499.90 },
        ],
      },
    },
  });

  const invoice3 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-000003",
      customerId: customers[2].id,
      userId: user.id,
      status: "overdue",
      issueDate: new Date(now.getFullYear(), now.getMonth() - 2, 1),
      dueDate: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      subtotal: 649.50,
      taxRate: 0.08,
      taxAmount: 51.96,
      total: 701.46,
      items: {
        create: [
          { description: "A4 Paper (500 sheets)", quantity: 50, unitPrice: 12.99, total: 649.50 },
        ],
      },
    },
  });

  const invoice4 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-000004",
      customerId: customers[3].id,
      userId: admin.id,
      status: "draft",
      issueDate: now,
      dueDate: new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()),
      subtotal: 2399.88,
      taxRate: 0.1,
      taxAmount: 239.99,
      total: 2639.87,
      items: {
        create: [
          { description: "Project Management Suite - Annual", quantity: 12, unitPrice: 199.99, total: 2399.88 },
        ],
      },
    },
  });
  console.log("Created 4 invoices");

  // Create employees
  const employees = await Promise.all([
    prisma.employee.upsert({
      where: { employeeId: "EMP-000001" },
      update: {},
      create: {
        employeeId: "EMP-000001",
        firstName: "John",
        lastName: "Smith",
        email: "john.smith@company.com",
        phone: "+1-555-1001",
        department: "Engineering",
        position: "Senior Developer",
        baseSalary: 8500,
        taxRate: 0.22,
        startDate: new Date("2023-01-15"),
      },
    }),
    prisma.employee.upsert({
      where: { employeeId: "EMP-000002" },
      update: {},
      create: {
        employeeId: "EMP-000002",
        firstName: "Sarah",
        lastName: "Johnson",
        email: "sarah.j@company.com",
        phone: "+1-555-1002",
        department: "Marketing",
        position: "Marketing Manager",
        baseSalary: 7200,
        taxRate: 0.20,
        startDate: new Date("2023-03-01"),
      },
    }),
    prisma.employee.upsert({
      where: { employeeId: "EMP-000003" },
      update: {},
      create: {
        employeeId: "EMP-000003",
        firstName: "Michael",
        lastName: "Chen",
        email: "m.chen@company.com",
        phone: "+1-555-1003",
        department: "Engineering",
        position: "Full Stack Developer",
        baseSalary: 7800,
        taxRate: 0.22,
        startDate: new Date("2023-06-15"),
      },
    }),
    prisma.employee.upsert({
      where: { employeeId: "EMP-000004" },
      update: {},
      create: {
        employeeId: "EMP-000004",
        firstName: "Emily",
        lastName: "Davis",
        email: "e.davis@company.com",
        phone: "+1-555-1004",
        department: "Sales",
        position: "Sales Representative",
        baseSalary: 5500,
        taxRate: 0.18,
        startDate: new Date("2024-01-10"),
      },
    }),
    prisma.employee.upsert({
      where: { employeeId: "EMP-000005" },
      update: {},
      create: {
        employeeId: "EMP-000005",
        firstName: "Robert",
        lastName: "Wilson",
        email: "r.wilson@company.com",
        phone: "+1-555-1005",
        department: "Finance",
        position: "Financial Analyst",
        baseSalary: 6800,
        taxRate: 0.20,
        startDate: new Date("2023-09-01"),
      },
    }),
    prisma.employee.upsert({
      where: { employeeId: "EMP-000006" },
      update: {},
      create: {
        employeeId: "EMP-000006",
        firstName: "Lisa",
        lastName: "Anderson",
        email: "l.anderson@company.com",
        phone: "+1-555-1006",
        department: "HR",
        position: "HR Director",
        baseSalary: 8000,
        taxRate: 0.22,
        startDate: new Date("2022-11-01"),
      },
    }),
  ]);
  console.log(`Created ${employees.length} employees`);

  // Create a completed payroll run
  const payrollRun = await prisma.payrollRun.create({
    data: {
      runNumber: "PR-000001",
      periodStart: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      periodEnd: new Date(now.getFullYear(), now.getMonth() - 1, 28),
      status: "completed",
      processedBy: admin.id,
      processedAt: new Date(now.getFullYear(), now.getMonth() - 1, 28),
      totalGross: employees.reduce((sum, e) => sum + e.baseSalary, 0),
      totalTax: employees.reduce((sum, e) => sum + e.baseSalary * e.taxRate, 0),
      totalNet: employees.reduce((sum, e) => sum + e.baseSalary * (1 - e.taxRate), 0),
      employeeCount: employees.length,
      payslips: {
        create: employees.map((emp) => ({
          employeeId: emp.id,
          grossPay: emp.baseSalary,
          taxDeduction: emp.baseSalary * emp.taxRate,
          otherDeductions: 0,
          netPay: emp.baseSalary * (1 - emp.taxRate),
        })),
      },
    },
  });
  console.log("Created payroll run with payslips");

  // Create stock movements
  await Promise.all([
    prisma.stockMovement.create({
      data: { productId: products[0].id, type: "in", quantity: 50, reference: "PO-001", notes: "Initial stock" },
    }),
    prisma.stockMovement.create({
      data: { productId: products[0].id, type: "out", quantity: 3, reference: "INV-000001", notes: "Sold to Acme Corp" },
    }),
    prisma.stockMovement.create({
      data: { productId: products[1].id, type: "in", quantity: 200, reference: "PO-002", notes: "Initial stock" },
    }),
    prisma.stockMovement.create({
      data: { productId: products[4].id, type: "out", quantity: 2, reference: "INV-000002", notes: "Sold to Globex" },
    }),
  ]);
  console.log("Created stock movements");

  console.log("\nSeed completed successfully!");
  console.log("\nDemo accounts:");
  console.log("  Admin: admin@businessapp.com / admin123!");
  console.log("  User:  user@businessapp.com / user123!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
