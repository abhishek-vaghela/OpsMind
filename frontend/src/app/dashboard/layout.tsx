
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import DashboardShell from "./dashboard-shell";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Read authentication cookie.
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("opsmind_access_token")?.value;

  // Redirect unauthenticated users.
  if (!accessToken) {
    redirect("/login");
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error("API configuration is missing.");
  }

  // Verify authentication with the backend.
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

  if (!authResponse.ok) {
    redirect("/login");
  }

  return <DashboardShell>{children}</DashboardShell>;
}
