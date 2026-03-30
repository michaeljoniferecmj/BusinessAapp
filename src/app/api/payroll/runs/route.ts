import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateId } from "@/lib/utils";
import { z } from "zod";

const createRunSchema = z.object({
  periodStart: z.string().min(1, "Period start is required"),
  periodEnd: z.string().min(1, "Period end is required"),
  notes: z.string().optional().nullable(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    const skip = (page - 1) * limit;

    const [runs, total] = await Promise.all([
      prisma.payrollRun.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.payrollRun.count(),
    ]);

    return NextResponse.json({
      runs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching payroll runs:", error);
    return NextResponse.json(
      { error: "Failed to fetch payroll runs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = createRunSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const data = validation.data;
    const runNumber = generateId("PR");

    // Get all active employees
    const activeEmployees = await prisma.employee.findMany({
      where: { status: "active" },
    });

    if (activeEmployees.length === 0) {
      return NextResponse.json(
        { error: "No active employees found to include in this pay run" },
        { status: 400 }
      );
    }

    // Calculate totals
    let totalGross = 0;
    let totalTax = 0;
    let totalNet = 0;

    const payslipData = activeEmployees.map((emp) => {
      const grossPay = emp.baseSalary;
      const taxDeduction = grossPay * emp.taxRate;
      const netPay = grossPay - taxDeduction;

      totalGross += grossPay;
      totalTax += taxDeduction;
      totalNet += netPay;

      return {
        employeeId: emp.id,
        grossPay,
        taxDeduction,
        otherDeductions: 0,
        netPay,
        overtime: 0,
        bonus: 0,
      };
    });

    // Create the payroll run and payslips in a transaction
    const payrollRun = await prisma.$transaction(async (tx) => {
      const run = await tx.payrollRun.create({
        data: {
          runNumber,
          periodStart: new Date(data.periodStart),
          periodEnd: new Date(data.periodEnd),
          status: "draft",
          totalGross,
          totalTax,
          totalNet,
          employeeCount: activeEmployees.length,
          notes: data.notes || null,
        },
      });

      await tx.payslip.createMany({
        data: payslipData.map((ps) => ({
          ...ps,
          payrollRunId: run.id,
        })),
      });

      return run;
    });

    return NextResponse.json(payrollRun, { status: 201 });
  } catch (error) {
    console.error("Error creating payroll run:", error);
    return NextResponse.json(
      { error: "Failed to create payroll run" },
      { status: 500 }
    );
  }
}
