
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const token =
      typeof body.token === "string" ? body.token : "";

    const newPassword =
      typeof body.newPassword === "string"
        ? body.newPassword
        : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { message: "Invalid or expired reset link." },
        { status: 400 },
      );
    }

    if (
      newPassword.length < 8 ||
      newPassword.trim().length === 0 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      return NextResponse.json(
        {
          message:
            "Password must be at least 8 characters and no more than 72 bytes.",
        },
        { status: 400 },
      );
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing." },
        { status: 500 },
      );
    }

    const response = await fetch(
      `${apiUrl}/auth/reset-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, newPassword }),
        cache: "no-store",
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to reset your password. Please try again." },
      { status: 500 },
    );
  }
}
