
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const organizationName = body.organizationName?.trim();
    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (
      typeof organizationName !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !organizationName ||
      !name ||
      !email ||
      !password
    ) {
      return NextResponse.json(
        { message: "All fields are required." },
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

    const backendResponse = await fetch(`${apiUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName,
        name,
        email,
        password,
      }),
      cache: "no-store",
    });

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || "Unable to create your account.";

      const status =
        backendResponse.status >= 400 &&
        backendResponse.status < 500
          ? backendResponse.status
          : 502;

      return NextResponse.json({ message }, { status });
    }

    if (!data.accessToken) {
      return NextResponse.json(
        { message: "The authentication server returned an invalid response." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      message: "Account created successfully.",
      user: data.user,
    });

    response.cookies.set("opsmind_access_token", data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the authentication server." },
      { status: 500 },
    );
  }
}
