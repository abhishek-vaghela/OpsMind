export type UserRole = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

export type Permission =
  | "dashboard"
  | "projects"
  | "tasks"
  | "my-work"
  | "team"
  | "documents"
  | "calendar"
  | "automation"
  | "analytics"
  | "ai-insights"
  | "organization-settings";

const rolePermissions: Record<UserRole, Permission[]> = {
  OWNER: [
    "dashboard",
    "projects",
    "tasks",
    "my-work",
    "team",
    "documents",
    "calendar",
    "automation",
    "analytics",
    "ai-insights",
    "organization-settings",
  ],

  ADMIN: [
    "dashboard",
    "projects",
    "tasks",
    "my-work",
    "team",
    "documents",
    "calendar",
    "automation",
    "analytics",
    "ai-insights",
    "organization-settings",
  ],

  MANAGER: [
    "dashboard",
    "projects",
    "tasks",
    "my-work",
    "documents",
    "calendar",
    "analytics",
    "ai-insights",
  ],

  EMPLOYEE: [
    "dashboard",
    "projects",
    "my-work",
    "documents",
    "calendar",
    "ai-insights",
  ],
};

export function hasPermission(
  role: UserRole | null | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;

  return rolePermissions[role]?.includes(permission) ?? false;
}