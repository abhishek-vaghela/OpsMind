
"use client";

import { useEffect, useState } from "react";

import {
  ArrowUpRight,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Users,
  Sparkles,
  Plus,
  MoreHorizontal,
  Circle,
  CalendarDays,
  TrendingUp,
  FileText,
  Zap,
  Loader2,
  AlertCircle,
} from "lucide-react";

type DashboardData = {
  stats: {
    totalProjects: number;
    completedTasks: number;
    teamMembers: number;
    pendingTasks: number;
  };
  projects: {
    id: string;
    name: string;
    description: string | null;
    status: string;
    startDate: string | null;
    dueDate: string | null;
    progress: number;
    totalTasks: number;
    completedTasks: number;
    totalMembers: number;
  }[];
  recentTasks: {
    id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    dueDate: string | null;
    project: {
      name: string;
    };
    assignedTo: {
      id: string;
      name: string;
    } | null;
  }[];
  recentActivities: {
    id: string;
    action: string;
    description: string;
    entityType: string | null;
    entityId: string | null;
    createdAt: string;
    user: {
      id: string;
      name: string;
    } | null;
  }[];
};

const statConfig = [
  {
    title: "Total Projects",
    key: "totalProjects" as const,
    detail: "Projects in your workspace",
    icon: BriefcaseBusiness,
    color: "bg-violet-100 text-violet-700",
  },
  {
    title: "Tasks Completed",
    key: "completedTasks" as const,
    detail: "Successfully completed tasks",
    icon: CheckCircle2,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    title: "Team Members",
    key: "teamMembers" as const,
    detail: "Members in your organization",
    icon: Users,
    color: "bg-blue-100 text-blue-700",
  },
  {
    title: "Pending Tasks",
    key: "pendingTasks" as const,
    detail: "Tasks not yet completed",
    icon: Clock3,
    color: "bg-orange-100 text-orange-700",
  },
];

function formatDate(date: string | null) {
  if (!date) return "No deadline";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
function formatRelativeTime(date: string, now: number | null) {
    if (now === null) return "Loading...";
  
    const timestamp = new Date(date).getTime();
  
    if (Number.isNaN(timestamp)) return "Unknown";
  
    const seconds = Math.max(
      0,
      Math.floor((now - timestamp) / 1000)
    );
  
    if (seconds < 60) return "Just now";
  
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minutes ago`;
  
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
  
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
  }

function getPriorityStyle(priority: string) {
  switch (priority) {
    case "URGENT":
      return "text-rose-700 bg-rose-50";
    case "HIGH":
      return "text-orange-700 bg-orange-50";
    case "MEDIUM":
      return "text-amber-700 bg-amber-50";
    default:
      return "text-emerald-700 bg-emerald-50";
  }
}

function getProjectColor(index: number) {
  const colors = [
    "bg-violet-500",
    "bg-blue-500",
    "bg-pink-500",
    "bg-emerald-500",
    "bg-orange-500",
  ];

  return colors[index % colors.length];
}

export default function DashboardPage() {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState<number | null>(null);

useEffect(() => {
  setCurrentTime(Date.now());
}, []);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "/api/dashboard/overview",
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load dashboard.",
          );
        }

        if (active) {
          setDashboard(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const stats = dashboard
    ? statConfig.map((item) => ({
        ...item,
        value: dashboard.stats[item.key],
      }))
    : [];

  return (
    <div className="space-y-7">

      {/* Welcome section */}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-sm font-medium text-violet-600">
            Workspace overview
          </p>

          <h2 className="text-2xl font-bold tracking-tight text-[#21183c] sm:text-3xl">
            Your dashboard
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Here's what's happening in your workspace.
          </p>
        </div>

        <button
          type="button"
          className="flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-[#5936a8] to-[#8652d9] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5"
        >
          <Plus size={17} />
          Create new
        </button>
      </section>

      {/* Error state */}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />

          <div className="flex-1">
            {error}
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-44 animate-pulse rounded-[22px] border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="h-11 w-11 rounded-xl bg-gray-100" />
                <div className="mt-6 h-3 w-28 rounded bg-gray-100" />
                <div className="mt-3 h-8 w-16 rounded bg-gray-100" />
              </div>
            ))
          : stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-[22px] border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={21} />
                    </div>

                    <button
                      type="button"
                      aria-label={`More options for ${stat.title}`}
                    >
                      <MoreHorizontal
                        className="text-gray-400"
                        size={20}
                      />
                    </button>
                  </div>

                  <p className="mt-5 text-sm text-gray-500">
                    {stat.title}
                  </p>

                  <h3 className="mt-1 text-3xl font-bold text-[#241b3e]">
                    {stat.value.toLocaleString("en-IN")}
                  </h3>

                  <p className="mt-2 text-xs text-gray-400">
                    {stat.detail}
                  </p>
                </div>
              );
            })}
      </section>

      {/* Project progress + AI insights */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">

        {/* Projects */}

        <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#241b3e]">
                Project Overview
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Track your active project progress
              </p>
            </div>

            <button
              type="button"
              className="flex items-center gap-1 text-xs font-semibold text-violet-600"
            >
              View all <ArrowRight size={14} />
            </button>
          </div>

          {loading ? (
            <div className="mt-6 flex items-center justify-center py-12 text-sm text-gray-400">
              <Loader2 className="mr-2 animate-spin" size={18} />
              Loading projects...
            </div>
          ) : dashboard?.projects.length ? (
            <div className="mt-6 space-y-6">
              {dashboard.projects.map((project, index) => (
                <div key={project.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800">
                        {project.name}
                      </h4>

                      <p className="mt-1 text-xs text-gray-400">
                        {project.description || project.status.replace("_", " ")}
                      </p>
                    </div>

                    <span className="text-sm font-bold text-[#33245f]">
                      {project.progress}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${getProjectColor(index)}`}
                      style={{
                        width: `${project.progress}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-xs text-gray-400">
                      {project.completedTasks}/{project.totalTasks} tasks
                      <span className="mx-2">·</span>
                      {project.totalMembers} members
                    </div>

                    <span className="text-[11px] text-gray-400">
                      Due {formatDate(project.dueDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-2xl bg-violet-50 p-4 text-violet-600">
                <BriefcaseBusiness size={28} />
              </div>

              <h4 className="mt-4 text-sm font-semibold text-gray-700">
                No projects yet
              </h4>

              <p className="mt-2 max-w-xs text-xs leading-5 text-gray-400">
                Create your first project to start tracking progress here.
              </p>
            </div>
          )}
        </div>

        {/* AI Insights preview */}

        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#49318f] via-[#6844b6] to-[#9162d7] p-6 text-white shadow-lg shadow-violet-200">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[30px] border-white/10" />

          <div className="absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-2xl" />

          <div className="relative">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-white/15 p-2">
                <Sparkles size={21} />
              </div>

              <span className="text-sm font-semibold">
                OpsMind Intelligence
              </span>
            </div>

            <div className="mt-7">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-medium tracking-wide">
                AI INSIGHT PREVIEW
              </span>

              <h3 className="mt-4 text-2xl font-bold leading-tight">
                Smarter decisions start here.
              </h3>

              <p className="mt-3 text-sm leading-6 text-violet-100">
                OpsMind Intelligence will analyse your project
                progress and task completion patterns to help
                identify bottlenecks and improve team performance.
              </p>
            </div>

            <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Zap size={16} />
                Intelligence engine
              </div>

              <p className="mt-2 text-xs leading-5 text-violet-100">
                AI-powered recommendations will appear here
                when the intelligence module is connected.
              </p>
            </div>

            <button
              type="button"
              className="mt-6 flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-violet-800 transition hover:bg-violet-50"
            >
              Explore AI insights <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* Recent tasks + activity */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">

        {/* Recent tasks */}

        <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#241b3e]">
                Recent Tasks
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Keep track of your team's work
              </p>
            </div>

            <button
              type="button"
              className="text-xs font-semibold text-violet-600"
            >
              View all
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-400">
              Loading tasks...
            </div>
          ) : dashboard?.recentTasks.length ? (
            <div className="mt-5 space-y-1">
              {dashboard.recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-4 transition hover:bg-violet-50/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {task.status === "COMPLETED" ? (
                      <CheckCircle2
                        size={18}
                        className="shrink-0 text-emerald-500"
                      />
                    ) : (
                      <Circle
                        size={18}
                        className="shrink-0 text-gray-300"
                      />
                    )}

                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-gray-800">
                        {task.title}
                      </h4>

                      <p className="mt-1 text-xs text-gray-400">
                        {task.project.name}
                        {task.assignedTo
                          ? ` · ${task.assignedTo.name}`
                          : " · Unassigned"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${getPriorityStyle(task.priority)}`}
                    >
                      {task.priority}
                    </span>

                    <span className="whitespace-nowrap text-[11px] text-gray-400">
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Circle size={28} className="text-gray-300" />

              <h4 className="mt-4 text-sm font-semibold text-gray-700">
                No tasks yet
              </h4>

              <p className="mt-2 text-xs text-gray-400">
                Your recent tasks will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Recent activity */}

        <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#241b3e]">
                Recent Activity
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                What's happening in your team
              </p>
            </div>

            <MoreHorizontal size={20} className="text-gray-400" />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-400">
              Loading activity...
            </div>
          ) : dashboard?.recentActivities.length ? (
            <div className="mt-6 space-y-6">
              {dashboard.recentActivities.map((activity, index) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      [
                        "bg-violet-100 text-violet-700",
                        "bg-blue-100 text-blue-700",
                        "bg-pink-100 text-pink-700",
                      ][index % 3]
                    }`}
                  >
                    {activity.user?.name
                      ? activity.user.name
                          .split(" ")
                          .map((part) => part[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "SY"}
                  </div>

                  <div>
                    <p className="text-xs font-medium leading-5 text-gray-700">
                      {activity.description}
                    </p>

                    <p className="mt-1 text-[11px] text-gray-400">
                      {activity.user?.name || "System"} ·{" "}
                      {formatRelativeTime(activity.createdAt, currentTime)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users size={28} className="text-gray-300" />

              <h4 className="mt-4 text-sm font-semibold text-gray-700">
                No recent activity
              </h4>

              <p className="mt-2 text-xs text-gray-400">
                Workspace activity will appear here.
              </p>
            </div>
          )}

          <button
            type="button"
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-50 py-3 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
          >
            View activity history <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* Bottom information */}

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex items-center gap-4 rounded-[22px] border border-gray-100 bg-white p-5 shadow-sm">
          <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
            <CalendarDays size={24} />
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#241b3e]">
              Upcoming deadlines
            </h4>

            <p className="mt-1 text-xs text-gray-400">
              {loading
                ? "Loading deadlines..."
                : `${dashboard?.stats.pendingTasks ?? 0} tasks are pending.`}
            </p>
          </div>

          <ArrowRight
            size={17}
            className="ml-auto text-gray-400"
          />
        </div>

        <div className="flex items-center gap-4 rounded-[22px] border border-gray-100 bg-white p-5 shadow-sm">
          <div className="rounded-2xl bg-pink-50 p-3 text-pink-600">
            <FileText size={24} />
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#241b3e]">
              Document center
            </h4>

            <p className="mt-1 text-xs text-gray-400">
              Manage your workspace files.
            </p>
          </div>

          <ArrowRight
            size={17}
            className="ml-auto text-gray-400"
          />
        </div>
      </section>

      <p className="pb-2 text-center text-[10px] text-gray-400">
        OpsMind Workspace · Live dashboard
      </p>
    </div>
  );
}
