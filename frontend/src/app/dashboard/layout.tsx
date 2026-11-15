
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
export const instant = false;

import DashboardShell from "./dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Read the authentication cookie on the server.
  const cookieStore = await cookies();

  const accessToken = cookieStore.get("opsmind_access_token")?.value;

  // No token means the user is not logged in.
  if (!accessToken) {
    redirect("/login");
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error("API configuration is missing.");
  }

  // Verify the token with the NestJS backend.
  let authResponse: Response;

  try {
    authResponse = await fetch(`${apiUrl}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "Unable to connect to the authentication server.",
    );
  }

  // Invalid or expired token.
  if (!authResponse.ok) {
    redirect("/login");
  }

  // Authenticated user can access the dashboard.
  return <DashboardShell>{children}</DashboardShell>;
}
