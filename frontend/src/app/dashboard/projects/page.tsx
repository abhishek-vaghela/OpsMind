
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";
import {
  Plus,
  Search,
  FolderKanban,
  CalendarDays,
  MoreHorizontal,
  Users,
  ArrowUpRight,
  X,
  BriefcaseBusiness,
  Loader2,
  Building2,
  UserRound,
  AlertCircle,
} from "lucide-react";

type ProjectStatus = "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Department = {
  id: string;
  name: string;
};

type Project = {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  dueDate: string | null;
  department: Department | null;
  projectManager: TeamMember | null;
  members: {
    user: TeamMember;
    role: string;
  }[];
  _count: {
    tasks: number;
  };
};

const statusStyles: Record<ProjectStatus, string> = {
  PLANNING: "bg-blue-50 text-blue-600",
  ACTIVE: "bg-emerald-50 text-emerald-600",
  ON_HOLD: "bg-orange-50 text-orange-600",
  COMPLETED: "bg-purple-50 text-purple-600",
};

// Safely reads JSON and identifies the failing API.
async function readApiResponse<T>(
  response: Response,
  endpoint: string,
): Promise<T> {
  const text = await response.text();

  let data: unknown;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `${endpoint} returned invalid JSON. HTTP ${response.status}. Response: ${text.slice(0, 200)}`,
    );
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : `HTTP ${response.status}`;

    throw new Error(`${endpoint}: ${message}`);
  }

  return data as T;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [showModal, setShowModal] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [projectManagerId, setProjectManagerId] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [projectStatus, setProjectStatus] =
    useState<ProjectStatus>("PLANNING");

  // Load projects, departments and users.
  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [projectsResponse, departmentsResponse, usersResponse] =
        await Promise.all([
          fetch("/api/projects", { cache: "no-store" }),
          fetch("/api/departments", { cache: "no-store" }),
          fetch("/api/users", { cache: "no-store" }),
        ]);

      const [projectsData, departmentsData, usersData] =
        await Promise.all([
          readApiResponse<Project[]>(
            projectsResponse,
            "Projects API",
          ),
          readApiResponse<Department[]>(
            departmentsResponse,
            "Departments API",
          ),
          readApiResponse<TeamMember[]>(
            usersResponse,
            "Users API",
          ),
        ]);

      if (
        !Array.isArray(projectsData) ||
        !Array.isArray(departmentsData) ||
        !Array.isArray(usersData)
      ) {
        throw new Error(
          "An API returned an unexpected data format. Expected an array.",
        );
      }

      setProjects(projectsData);
      setDepartments(departmentsData);
      setTeamMembers(usersData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load projects.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Search and filtering.
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.name.toLowerCase().includes(search.toLowerCase()) ||
        (project.description || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter =
        filter === "ALL" || project.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [projects, search, filter]);

  // Statistics.
  const activeCount = projects.filter(
    (project) => project.status === "ACTIVE",
  ).length;

  const completedCount = projects.filter(
    (project) => project.status === "COMPLETED",
  ).length;

  const uniqueMemberCount = new Set(
    projects.flatMap((project) =>
      project.members.map((member) => member.user.id),
    ),
  ).size;

  // Reset create form.
  function resetForm() {
    setProjectName("");
    setDescription("");
    setStartDate("");
    setDueDate("");
    setDepartmentId("");
    setProjectManagerId("");
    setSelectedMembers([]);
    setProjectStatus("PLANNING");
  }

  // Select or deselect a team member.
  function toggleMember(memberId: string) {
    setSelectedMembers((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  }

  // Create project.
  async function createProject(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    if (!projectName.trim()) return;

    if (
      startDate &&
      dueDate &&
      new Date(dueDate) < new Date(startDate)
    ) {
      setError("Due date cannot be earlier than start date.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: projectName.trim(),
          description: description.trim() || undefined,
          status: projectStatus,
          startDate: startDate || undefined,
          dueDate: dueDate || undefined,
          departmentId: departmentId || undefined,
          projectManagerId: projectManagerId || undefined,
          memberIds: selectedMembers,
        }),
      });

      await readApiResponse<Project>(response, "Create Project API");

      resetForm();
      setShowModal(false);

      await loadProjects();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create project.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatDate(date: string | null) {
    if (!date) return "No deadline";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const stats = [
    {
      label: "Total Projects",
      value: projects.length,
      icon: FolderKanban,
      color: "bg-violet-100 text-violet-600",
    },
    {
      label: "Active Projects",
      value: activeCount,
      icon: ArrowUpRight,
      color: "bg-emerald-100 text-emerald-600",
    },
    {
      label: "Completed",
      value: completedCount,
      icon: BriefcaseBusiness,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Team Members",
      value: uniqueMemberCount,
      icon: Users,
      color: "bg-pink-100 text-pink-600",
    },
  ];

  return (
    <div className="min-h-full space-y-7 pb-10 text-slate-800">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
            <span>Workspace</span>
            <span>/</span>
            <span className="font-medium text-violet-600">
              Projects
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Projects
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Plan, organize and track all your team&apos;s projects.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setShowModal(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {/* Error message */}
      {error && !showModal && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1 break-words">{error}</div>
          <button
            onClick={loadProjects}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {loading ? "—" : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["ALL", "All"],
            ["ACTIVE", "Active"],
            ["PLANNING", "Planning"],
            ["ON_HOLD", "On Hold"],
            ["COMPLETED", "Completed"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                filter === value
                  ? "bg-violet-600 text-white"
                  : "bg-slate-50 text-slate-500 hover:bg-violet-50 hover:text-violet-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Project list */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            All Projects
          </h2>

          <span className="text-sm text-slate-400">
            {filteredProjects.length} projects
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-100 bg-white">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <Loader2
                className="animate-spin text-violet-600"
                size={22}
              />
              Loading your projects...
            </div>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-violet-200 bg-white px-5 text-center">
            <div className="mb-5 rounded-2xl bg-violet-50 p-5 text-violet-600">
              <FolderKanban size={32} />
            </div>

            <h3 className="text-lg font-bold text-slate-800">
              {search || filter !== "ALL"
                ? "No matching projects"
                : "No projects yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
              {search || filter !== "ALL"
                ? "Try changing your search or filter."
                : "Create your first project and start organizing your team's work."}
            </p>

            {!search && filter === "ALL" && (
              <button
                onClick={() => setShowModal(true)}
                className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <Plus size={17} />
                Create First Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {filteredProjects.map((project) => (
             <Link
             key={project.id}
             href={`/dashboard/projects/${project.id}`}
             className="block rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg"
           >
                <div className="flex items-start justify-between">
                  <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                    <FolderKanban size={22} />
                  </div>

                  <button
                    aria-label="Project options"
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900">
                    {project.name}
                  </h3>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[project.status]}`}
                  >
                    {project.status.replace("_", " ")}
                  </span>
                </div>

                <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Building2 size={15} className="text-violet-500" />
                    {project.department?.name || "No department assigned"}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <UserRound size={15} className="text-violet-500" />
                    {project.projectManager?.name || "No manager assigned"}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span className="flex items-center gap-2">
                    <Users size={15} />
                    {project.members.length} member(s)
                  </span>

                  <span className="flex items-center gap-2">
                    <FolderKanban size={15} />
                    {project._count.tasks} task(s)
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={15} />
                    Due: {formatDate(project.dueDate)}
                  </span>

                  {project.members.length > 0 && (
                    <div className="flex -space-x-2">
                      {project.members.slice(0, 4).map((member) => (
                        <div
                          key={member.user.id}
                          title={member.user.name}
                          className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-[10px] font-bold text-violet-700"
                        >
                          {member.user.name.slice(0, 1).toUpperCase()}
                        </div>
                      ))}

                      {project.members.length > 4 && (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[10px] font-bold text-slate-600">
                          +{project.members.length - 4}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create project modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Create New Project
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Set up your project, department and team.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  setError("");
                }}
                aria-label="Close modal"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={createProject} className="space-y-5">

              {/* Project name */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Project Name *
                </label>

                <input
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Website Redesign"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Describe the project..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              {/* Department and status */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Department
                  </label>

                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                  >
                    <option value="">No department</option>

                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Project Status
                  </label>

                  <select
                    value={projectStatus}
                    onChange={(e) =>
                      setProjectStatus(e.target.value as ProjectStatus)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                  >
                    <option value="PLANNING">Planning</option>
                    <option value="ACTIVE">Active</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>

              {/* Project manager */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Project Manager
                </label>

                <select
                  value={projectManagerId}
                  onChange={(e) => setProjectManagerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                >
                  <option value="">Select project manager</option>

                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Team members */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Assign Team Members
                </label>

                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                  {teamMembers.length === 0 ? (
                    <p className="p-2 text-sm text-slate-400">
                      No team members available.
                    </p>
                  ) : (
                    teamMembers.map((member) => (
                      <label
                        key={member.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 transition hover:bg-violet-50"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(member.id)}
                          onChange={() => toggleMember(member.id)}
                          className="h-4 w-4 accent-violet-600"
                        />

                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                          {member.name.slice(0, 1).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-700">
                            {member.name}
                          </p>

                          <p className="truncate text-xs text-slate-400">
                            {member.email}
                          </p>
                        </div>

                        <span className="text-xs text-slate-400">
                          {member.role}
                        </span>
                      </label>
                    ))
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  {selectedMembers.length} team member(s) selected.
                  The project manager is also added as a project manager.
                </p>
              </div>

              {/* Dates */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Start Date
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Due Date
                  </label>

                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={startDate || undefined}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>
              </div>

              {/* Form error */}
              {error && (
                <div className="flex items-start gap-2 break-words rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setError("");
                  }}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={17} className="animate-spin" />
                  )}

                  {saving ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
