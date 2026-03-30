import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const updateEmployeeSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional().nullable(),
  department: z.string().min(1).optional(),
  position: z.string().min(1).optional(),
  baseSalary: z.number().min(0).optional(),
  payFrequency: z.enum(["weekly", "biweekly", "monthly"]).optional(),
  taxRate: z.number().min(0).max(1).optional(),
  startDate: z.string().optional(),
  status: z.enum(["active", "inactive", "terminated"]).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: params.id },
      include: {
        payslips: {
          orderBy: { createdAt: "desc" },
          take: 20,
          include: {
            payrollRun: {
              select: {
                id: true,
                runNumber: true,
                periodStart: true,
                periodEnd: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(employee);
  } catch (error) {
    console.error("Error fetching employee:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const validation = updateEmployeeSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const existing = await prisma.employee.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Check email uniqueness if email is being changed
    if (validation.data.email && validation.data.email !== existing.email) {
      const emailTaken = await prisma.employee.findUnique({
        where: { email: validation.data.email },
      });
      if (emailTaken) {
        return NextResponse.json(
          { error: "An employee with this email already exists" },
          { status: 409 }
        );
      }
    }

    const updateData: Record<string, unknown> = { ...validation.data };
    if (validation.data.startDate) {
      updateData.startDate = new Date(validation.data.startDate);
    }

    const employee = await prisma.employee.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json(employee);
  } catch (error) {
    console.error("Error updating employee:", error);
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const existing = await prisma.employee.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Soft delete: set status to terminated and endDate to now
    const employee = await prisma.employee.update({
      where: { id: params.id },
      data: {
        status: "terminated",
        endDate: new Date(),
      },
    });

    return NextResponse.json(employee);
  } catch (error) {
    console.error("Error terminating employee:", error);
    return NextResponse.json(
      { error: "Failed to terminate employee" },
      { status: 500 }
    );
  }
}
