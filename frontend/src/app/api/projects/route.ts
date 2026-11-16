
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function forwardRequest(
  method: "GET" | "POST",
  request?: Request,
) {
  try {
    if (!API_URL) {
      return NextResponse.json(
        { message: "NEXT_PUBLIC_API_URL is not configured." },
        { status: 500 },
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("opsmind_access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please log in again." },
        { status: 401 },
      );
    }

    const body =
      method === "POST" && request
        ? await request.text()
        : undefined;

    const response = await fetch(`${API_URL}/projects`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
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
    console.error("Projects API error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to the Projects API.",
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  return forwardRequest("GET");
}

export async function POST(request: Request) {
  return forwardRequest("POST", request);
}
