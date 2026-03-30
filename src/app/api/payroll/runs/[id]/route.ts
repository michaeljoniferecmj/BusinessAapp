import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";

const updateRunSchema = z.object({
  status: z.enum(["draft", "processing", "completed", "cancelled"]).optional(),
  notes: z.string().optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const run = await prisma.payrollRun.findUnique({
      where: { id: params.id },
      include: {
        payslips: {
          include: {
            employee: {
              select: {
                id: true,
                employeeId: true,
                firstName: true,
                lastName: true,
                email: true,
                department: true,
                position: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!run) {
      return NextResponse.json(
        { error: "Payroll run not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(run);
  } catch (error) {
    console.error("Error fetching payroll run:", error);
    return NextResponse.json(
      { error: "Failed to fetch payroll run" },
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
    const validation = updateRunSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const existing = await prisma.payrollRun.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Payroll run not found" },
        { status: 404 }
      );
    }

    // Validate status transitions
    const { status } = validation.data;
    if (status) {
      const validTransitions: Record<string, string[]> = {
        draft: ["processing", "cancelled"],
        processing: ["completed", "cancelled"],
        completed: [],
        cancelled: [],
      };

      if (!validTransitions[existing.status]?.includes(status)) {
        return NextResponse.json(
          {
            error: `Cannot transition from "${existing.status}" to "${status}"`,
          },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = { ...validation.data };

    // When completing, set processedAt and processedBy
    if (status === "completed") {
      updateData.processedAt = new Date();
      const session = await getServerSession(authOptions);
      if (session?.user) {
        updateData.processedBy = (session.user as { id?: string }).id || session.user.name || session.user.email;
      }
    }

    const run = await prisma.payrollRun.update({
      where: { id: params.id },
      data: updateData,
      include: {
        payslips: {
          include: {
            employee: {
              select: {
                id: true,
                employeeId: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(run);
  } catch (error) {
    console.error("Error updating payroll run:", error);
    return NextResponse.json(
      { error: "Failed to update payroll run" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const existing = await prisma.payrollRun.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Payroll run not found" },
        { status: 404 }
      );
    }

    // Only allow deleting drafts
    if (existing.status !== "draft") {
      return NextResponse.json(
        { error: "Only draft payroll runs can be deleted" },
        { status: 400 }
      );
    }

    // Delete payslips first, then the run
    await prisma.$transaction(async (tx) => {
      await tx.payslip.deleteMany({
        where: { payrollRunId: params.id },
      });
      await tx.payrollRun.delete({
        where: { id: params.id },
      });
    });

    return NextResponse.json({ message: "Payroll run deleted successfully" });
  } catch (error) {
    console.error("Error deleting payroll run:", error);
    return NextResponse.json(
      { error: "Failed to delete payroll run" },
      { status: 500 }
    );
  }
}
