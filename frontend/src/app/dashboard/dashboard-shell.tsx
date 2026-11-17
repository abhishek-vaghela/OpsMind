
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { hasPermission, type Permission } from "@/lib/permissions";

import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Users,
  FileText,
  CalendarDays,
  Workflow,
  BarChart3,
  Sparkles,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  Plus,
  LogOut,
} from "lucide-react";

// User profile returned by the backend
type UserProfile = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";
  organization: {
    name: string;
  };
};

// Sidebar navigation items
const navigation: {
  name: string;
  href: string;
  icon: any;
  badge?: string;
  permission: Permission;
}[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard" },
  { name: "Projects", href: "/dashboard/projects", icon: FolderKanban, permission: "projects" },
  { name: "Tasks", href: "/dashboard/tasks", icon: ListTodo, badge: "12", permission: "tasks" },
  { name: "My Work", href: "/dashboard/my-work", icon: ListTodo, permission: "my-work" },
  { name: "Team", href: "/dashboard/team", icon: Users, permission: "team" },
  { name: "Documents", href: "/dashboard/documents", icon: FileText, permission: "documents" },
  { name: "Calendar", href: "/dashboard/calendar", icon: CalendarDays, permission: "calendar" },
  { name: "Automation", href: "/dashboard/automation", icon: Workflow, permission: "automation" },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3, permission: "analytics" },
  { name: "AI Insights", href: "/dashboard/ai-insights", icon: Sparkles, permission: "ai-insights" },
];

// Sidebar component
function Sidebar({
  pathname,
  onNavigate,
  user,
}: {
  pathname: string;
  onNavigate: () => void;
  user: UserProfile | null;
}) {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const organizationName =
    user?.organization?.name || "My Workspace";

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto rounded-[28px] bg-gradient-to-b from-[#49318f] via-[#392779] to-[#30216e] px-5 py-6 text-white shadow-[0_18px_45px_rgba(57,39,121,0.24)]">

      {/* Brand */}
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="mb-9 flex shrink-0 items-center gap-3 px-2"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
          <Sparkles size={23} />
        </div>

        <span className="text-[23px] font-bold tracking-tight">
          OpsMind
        </span>
      </Link>

      {/* Workspace selector */}
      <div className="relative mb-8 shrink-0">
        <button
          type="button"
          onClick={() => setWorkspaceOpen(!workspaceOpen)}
          aria-expanded={workspaceOpen}
          className="flex w-full items-center justify-between rounded-2xl bg-white/10 px-3 py-3 text-left transition hover:bg-white/15"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-300/20">
              <FolderKanban size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {organizationName}
              </p>

              <p className="text-[11px] text-violet-200">
                Business Workspace
              </p>
            </div>
          </div>

          <ChevronDown
            size={17}
            className={`shrink-0 text-violet-200 transition-transform ${
              workspaceOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {workspaceOpen && (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl border border-violet-100 bg-white p-2 text-gray-800 shadow-xl">
            <div className="rounded-xl bg-violet-50 p-3">
              <p className="break-words text-xs font-semibold text-violet-900">
                {organizationName}
              </p>

              <p className="mt-1 text-[10px] text-violet-600">
                Current organization
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />

                <span className="text-[10px] text-gray-500">
                  Active workspace
                </span>
              </div>
            </div>

            <Link
              href="/dashboard/settings"
              onClick={() => {
                setWorkspaceOpen(false);
                onNavigate();
              }}
              className="mt-2 flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-medium text-gray-700 transition hover:bg-violet-50 hover:text-violet-700"
            >
              <Settings size={15} />
              Manage workspace
              <span className="ml-auto">→</span>
            </Link>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
      {navigation
  .filter((item) => hasPermission(user?.role, item.permission))
  .map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname === item.href ||
                pathname.startsWith(item.href + "/");

          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center justify-between rounded-2xl px-3.5 py-3 transition-all duration-200 ${
                active
                  ? "bg-white/25 text-white shadow-sm"
                  : "text-violet-100 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={19} strokeWidth={1.9} />

                <span className="text-[13px] font-medium">
                  {item.name}
                </span>
              </span>

              {item.badge && (
                <span className="rounded-full bg-violet-400 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Settings */}
      <div className="mt-5 shrink-0 border-t border-white/15 pt-5">
        <Link
          href="/dashboard/settings"
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13px] transition ${
            pathname.startsWith("/dashboard/settings")
              ? "bg-white/25 text-white"
              : "text-violet-100 hover:bg-white/10"
          }`}
        >
          <Settings size={19} />
          <span className="font-medium">Settings</span>
        </Link>
      </div>

      {/* Actual logged-in user profile */}
      <div className="mt-5 flex shrink-0 items-center gap-3 border-t border-white/15 pt-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-300 to-violet-300 text-sm font-bold text-white">
          {user?.name?.charAt(0).toUpperCase() || "A"}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {user?.name || "Loading profile..."}
          </p>

          <p className="truncate text-[11px] text-violet-200">
            {user?.role || " "}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="rounded-xl p-2 text-violet-200 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={19} />
        </button>
      </div>
    </aside>
  );
}

// Main dashboard layout
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);

  // Fetch actual user profile
  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const profile: UserProfile = await response.json();

        if (!cancelled) {
          setUser(profile);
        }
      } catch (error) {
        console.error("Unable to load user profile:", error);
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="h-screen overflow-hidden bg-[#f5f3f8] p-3 sm:p-5 lg:p-7">

      {/* Main workspace container */}
      <div className="relative mx-auto flex h-full max-w-[1800px] gap-5 overflow-hidden rounded-[30px] border border-white/80 bg-white p-3 shadow-[0_12px_50px_rgba(48,33,110,0.07)] sm:p-4 lg:gap-7 lg:p-5">

        {/* Desktop sidebar */}
        <div className="hidden h-full w-[255px] shrink-0 lg:block">
          <Sidebar
            pathname={pathname}
            onNavigate={() => {}}
            user={user}
          />
        </div>

        {/* Mobile sidebar overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">

            {/* Background overlay */}
            <button
              aria-label="Close navigation"
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />

            {/* Mobile sidebar */}
            <div className="absolute inset-y-3 left-3 w-[270px]">
              <div className="relative h-full">

                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="absolute right-3 top-3 z-10 rounded-full bg-white/15 p-2 text-white"
                >
                  <X size={18} />
                </button>

                <Sidebar
                  pathname={pathname}
                  onNavigate={() => setMobileMenuOpen(false)}
                  user={user}
                />
              </div>
            </div>
          </div>
        )}

        {/* Main content section */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

          {/* Fixed topbar */}
          <header className="flex min-h-[66px] shrink-0 items-center justify-between gap-3 px-1 sm:px-3">

            {/* Left side */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="rounded-xl bg-violet-50 p-2.5 text-violet-700 transition hover:bg-violet-100 lg:hidden"
              >
                <Menu size={21} />
              </button>

              <div className="hidden items-center gap-2 lg:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />

                <span className="text-xs font-medium text-gray-500">
                  Workspace active
                </span>
              </div>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2 sm:gap-4">

              {/* Search */}
              <div className="hidden items-center gap-2 rounded-full border border-gray-100 bg-[#faf9fc] px-4 py-2.5 md:flex">
                <Search size={16} className="text-gray-400" />

                <input
                  type="search"
                  placeholder="Search OpsMind..."
                  aria-label="Search OpsMind"
                  className="w-36 bg-transparent text-xs text-gray-700 outline-none placeholder:text-gray-400 lg:w-48"
                />

                <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] text-gray-400">
                  ⌘ K
                </span>
              </div>

              {/* Notifications */}
              <button
                aria-label="Notifications"
                className="relative rounded-full p-2.5 text-gray-600 transition hover:bg-violet-50 hover:text-violet-700"
              >
                <Bell size={20} />

                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-pink-500" />
              </button>

              {/* Calendar */}
              <button
                aria-label="Calendar"
                className="hidden rounded-full p-2.5 text-gray-600 transition hover:bg-violet-50 hover:text-violet-700 sm:block"
              >
                <CalendarDays size={20} />
              </button>

              {/* Actual user avatar */}
              <div
                title={user?.name || "User profile"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-violet-100 bg-gradient-to-br from-violet-200 to-pink-200 text-xs font-bold text-violet-800"
              >
                {user?.name?.charAt(0).toUpperCase() || "A"}
              </div>

              {/* New button */}
              <button
                type="button"
                className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-violet-200 transition hover:shadow-lg sm:flex"
              >
                <Plus size={16} />
                New
              </button>
            </div>
          </header>

          {/* Independently scrollable dashboard content */}
          <div className="min-h-0 flex-1 overflow-y-auto px-1 py-5 sm:px-3 sm:py-7">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
