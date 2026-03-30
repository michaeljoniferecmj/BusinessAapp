import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateId } from "@/lib/utils";
import { z } from "zod";

const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  unitPrice: z.number().min(0, "Unit price must be non-negative"),
  costPrice: z.number().min(0, "Cost price must be non-negative").optional(),
  quantity: z.number().int().min(0, "Quantity must be non-negative").optional(),
  reorderLevel: z.number().int().min(0).optional(),
  unit: z.string().optional(),
  status: z.enum(["active", "inactive", "discontinued"]).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const status = searchParams.get("status") || "";

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    if (category) {
      where.categoryId = category;
    }

    if (status) {
      where.status = status;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = createProductSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const data = validation.data;
    const sku = generateId("SKU");

    const product = await prisma.product.create({
      data: {
        name: data.name,
        sku,
        description: data.description || null,
        categoryId: data.categoryId || null,
        unitPrice: data.unitPrice,
        costPrice: data.costPrice ?? 0,
        quantity: data.quantity ?? 0,
        reorderLevel: data.reorderLevel ?? 10,
        unit: data.unit || "pcs",
        status: data.status || "active",
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    // If initial quantity > 0, create a stock movement
    if (product.quantity > 0) {
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          type: "in",
          quantity: product.quantity,
          reference: "INITIAL",
          notes: "Initial stock on product creation",
        },
      });
    }

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
