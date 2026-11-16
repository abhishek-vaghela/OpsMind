
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function forwardRequest(
  request: NextRequest,
  context: RouteContext,
  method: "GET" | "PATCH" | "DELETE",
) {
  try {
    if (!API_URL) {
      return NextResponse.json(
        { message: "NEXT_PUBLIC_API_URL is not configured." },
        { status: 500 },
      );
    }

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { message: "Project ID is required." },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("opsmind_access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized. Please log in." },
        { status: 401 },
      );
    }

    const body =
      method === "PATCH" ? await request.text() : undefined;

    const response = await fetch(
      `${API_URL}/projects/${encodeURIComponent(id)}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body,
        cache: "no-store",
      },
    );

    const responseBody = await response.text();

    let data: unknown;

    try {
      data = responseBody ? JSON.parse(responseBody) : null;
    } catch {
      data = {
        message: responseBody.slice(0, 500) || "Invalid backend response.",
      };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Project detail proxy error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to the server.",
      },
      { status: 500 },
    );
  }
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  return forwardRequest(request, context, "GET");
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  return forwardRequest(request, context, "PATCH");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  return forwardRequest(request, context, "DELETE");
}
