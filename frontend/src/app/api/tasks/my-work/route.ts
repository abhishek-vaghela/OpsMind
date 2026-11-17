
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get("opsmind_access_token")?.value;
  
    try {
    if (!API_URL) {
      return NextResponse.json(
        { message: "NEXT_PUBLIC_API_URL is not configured." },
        { status: 500 },
      );
    }

    // const cookieStore = await cookies();
    // const token = cookieStore.get("opsmind_access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const response = await fetch(`${API_URL}/tasks/my-work`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const responseBody = await response.text();

    return new NextResponse(responseBody || null, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    console.error("My Work API error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to My Work API.",
      },
      { status: 500 },
    );
  }
}
