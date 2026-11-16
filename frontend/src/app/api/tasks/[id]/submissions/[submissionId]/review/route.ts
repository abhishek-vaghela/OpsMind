
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RouteContext = {
  params: Promise<{
    id: string;
    submissionId: string;
  }>;
};

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!API_URL) {
      return NextResponse.json(
        { message: "NEXT_PUBLIC_API_URL is not configured." },
        { status: 500 },
      );
    }

    const { id, submissionId } = await context.params;

    if (!id || !submissionId) {
      return NextResponse.json(
        { message: "Task ID and submission ID are required." },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("opsmind_access_token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const body = await request.text();

    const response = await fetch(
      `${API_URL}/tasks/${encodeURIComponent(id)}/submissions/${encodeURIComponent(submissionId)}/review`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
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
    console.error("Task review API error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to Task API.",
      },
      { status: 500 },
    );
  }
}
