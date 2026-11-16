
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RouteContext = {
  params: Promise<{
    id: string;
    userId: string;
  }>;
};

async function forwardRequest(
  request: NextRequest,
  context: RouteContext,
  method: 'PATCH' | 'DELETE',
) {
  try {
    const { id, userId } = await context.params;

    const cookieStore = await cookies();
    const token = cookieStore.get('opsmind_access_token')?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized.' },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${API_URL}/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        ...(method === 'PATCH'
          ? { body: await request.text() }
          : {}),
        cache: 'no-store',
      },
    );

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: 'Unable to update project member.' },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  return forwardRequest(request, context, 'PATCH');
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  return forwardRequest(request, context, 'DELETE');
}
