
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Read the secure authentication cookie.
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("opsmind_access_token")?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: "Not authenticated." },
        { status: 401 },
      );
    }

    // Get the NestJS API URL.
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!apiUrl) {
      return NextResponse.json(
        { message: "API configuration is missing." },
        { status: 500 },
      );
    }

    // Request real dashboard data from NestJS.
    const backendResponse = await fetch(
      `${apiUrl}/dashboard/overview`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      },
    );

    const data = await backendResponse.json();

    // Handle expired or invalid authentication.
    if (!backendResponse.ok) {
      const response = NextResponse.json(
        {
          message:
            backendResponse.status === 401
              ? "Your session is invalid or expired."
              : data.message || "Unable to load dashboard data.",
        },
        {
          status: backendResponse.status,
        },
      );

      if (backendResponse.status === 401) {
        response.cookies.set("opsmind_access_token", "", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
      }

      return response;
    }

    // Return dashboard data without caching.
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to the dashboard server." },
      { status: 502 },
    );
  }
}

