import { NextResponse } from "next/server";

export class ServiceError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function handleError(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { status: "error", message: error.message, errors: error.details },
      { status: error.status },
    );
  }
  console.error(error);
  return NextResponse.json(
    { status: "error", message: "Internal server error" },
    { status: 500 },
  );
}
