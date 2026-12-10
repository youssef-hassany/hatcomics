import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";

// DELETE - Delete a specific report (admins only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;

    await prisma.report.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Report deleted" });
  } catch (error) {
    return NextResponse.json(
      { error: `Failed to delete report: ${error}` },
      { status: 500 }
    );
  }
}
