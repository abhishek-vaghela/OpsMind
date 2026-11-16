
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('opsmind_access_token')?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized.' },
        { status: 401 },
      );
    }

    const response = await fetch(`${API_URL}/departments`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to load departments.' },
      { status: 500 },
    );
  }
}
