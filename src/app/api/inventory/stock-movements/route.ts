import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const createStockMovementSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  type: z.enum(["in", "out", "adjustment"]),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const productId = searchParams.get("productId") || "";
    const type = searchParams.get("type") || "";

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (productId) {
      where.productId = productId;
    }

    if (type) {
      where.type = type;
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: {
          product: {
            select: { id: true, name: true, sku: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.stockMovement.count({ where }),
    ]);

    return NextResponse.json({
      movements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching stock movements:", error);
    return NextResponse.json(
      { error: "Failed to fetch stock movements" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = createStockMovementSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // Calculate new quantity
    let newQuantity: number;
    switch (data.type) {
      case "in":
        newQuantity = product.quantity + data.quantity;
        break;
      case "out":
        newQuantity = product.quantity - data.quantity;
        if (newQuantity < 0) {
          return NextResponse.json(
            {
              error: `Insufficient stock. Current quantity: ${product.quantity}, requested: ${data.quantity}`,
            },
            { status: 400 }
          );
        }
        break;
      case "adjustment":
        // For adjustment, the quantity IS the new quantity
        newQuantity = data.quantity;
        break;
      default:
        return NextResponse.json(
          { error: "Invalid movement type" },
          { status: 400 }
        );
    }

    // Use transaction to create movement and update product
    const result = await prisma.$transaction(async (tx) => {
      const movement = await tx.stockMovement.create({
        data: {
          productId: data.productId,
          type: data.type,
          quantity: data.quantity,
          reference: data.reference || null,
          notes: data.notes || null,
        },
        include: {
          product: {
            select: { id: true, name: true, sku: true },
          },
        },
      });

      await tx.product.update({
        where: { id: data.productId },
        data: { quantity: newQuantity },
      });

      return movement;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error creating stock movement:", error);
    return NextResponse.json(
      { error: "Failed to create stock movement" },
      { status: 500 }
    );
  }
}
