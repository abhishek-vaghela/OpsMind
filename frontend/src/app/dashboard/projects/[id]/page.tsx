
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Building2,
  Users,
  UserRound,
  Pencil,
  Loader2,
  X,
  Save,
  FolderKanban,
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

async function readResponse<T>(response: Response): Promise<T> {
  const text = await response.text();

  let data: unknown;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `Invalid server response. HTTP ${response.status}: ${text.slice(0, 150)}`,
    );
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data
        ? String(data.message)
        : `HTTP ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}

function dateForInput(value: string | null) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function formatDate(value: string | null) {
  if (!value) return "Not set";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [project, setProject] = useState<Project | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNING");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [projectManagerId, setProjectManagerId] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [projectResponse, departmentsResponse, usersResponse] =
        await Promise.all([
          fetch(`/api/projects/${projectId}`, { cache: "no-store" }),
          fetch("/api/departments", { cache: "no-store" }),
          fetch("/api/users", { cache: "no-store" }),
        ]);

      const [projectData, departmentData, userData] = await Promise.all([
        readResponse<Project>(projectResponse),
        readResponse<Department[]>(departmentsResponse),
        readResponse<TeamMember[]>(usersResponse),
      ]);

      if (!Array.isArray(departmentData) || !Array.isArray(userData)) {
        throw new Error("Unexpected departments or users response.");
      }

      setProject(projectData);
      setDepartments(departmentData);
      setTeamMembers(userData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load project.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  function openEditForm() {
    if (!project) return;

    setName(project.name);
    setDescription(project.description || "");
    setStatus(project.status);
    setStartDate(dateForInput(project.startDate));
    setDueDate(dateForInput(project.dueDate));
    setDepartmentId(project.department?.id || "");
    setProjectManagerId(project.projectManager?.id || "");
    setMemberIds(project.members.map((member) => member.user.id));
    setError("");
    setEditing(true);
  }

  function toggleMember(id: string) {
    setMemberIds((current) =>
      current.includes(id)
        ? current.filter((memberId) => memberId !== id)
        : [...current, id],
    );
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }

    if (startDate && dueDate && dueDate < startDate) {
      setError("Due date cannot be earlier than start date.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          status,
          startDate: startDate || null,
          dueDate: dueDate || null,
          departmentId: departmentId || null,
          projectManagerId: projectManagerId || null,
          memberIds,
        }),
      });

      await readResponse<Project>(response);

      setEditing(false);
      await loadProject();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update project.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <Loader2 className="animate-spin text-violet-600" size={22} />
          Loading project...
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <div className="flex items-center gap-2 font-semibold text-red-600">
          <AlertCircle size={19} />
          Unable to load project
        </div>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <button
          onClick={loadProject}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="space-y-7 pb-10 text-slate-800">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push("/dashboard/projects")}
          className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-600"
        >
          <ArrowLeft size={17} />
          Back to Projects
        </button>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
              <span>Workspace</span>
              <span>/</span>
              <span>Projects</span>
              <span>/</span>
              <span className="text-violet-600">{project.name}</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {project.name}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Project overview and team information.
            </p>
          </div>

          <button
            onClick={openEditForm}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            <Pencil size={17} />
            Edit Project
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Project overview */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
              <FolderKanban size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-400">Project status</p>
              <span
                className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[project.status]}`}
              >
                {project.status.replace("_", " ")}
              </span>
            </div>
          </div>

          <div className="text-sm text-slate-400">
            {project._count?.tasks ?? 0} tasks
          </div>
        </div>

        <div className="mt-7">
          <h2 className="text-lg font-bold text-slate-900">
            About this project
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-500">
            {project.description || "No project description added yet."}
          </p>
        </div>

        <div className="mt-7 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays size={15} />
              Start Date
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {formatDate(project.startDate)}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays size={15} />
              Due Date
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {formatDate(project.dueDate)}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <Building2 size={15} />
              Department
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {project.department?.name || "Not assigned"}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <UserRound size={15} />
              Project Manager
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {project.projectManager?.name || "Not assigned"}
            </p>
          </div>
        </div>
      </div>

      {/* Team */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Project Team
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Members assigned to this project.
            </p>
          </div>

          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <Users size={21} />
          </div>
        </div>

        {project.members.length === 0 ? (
          <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-400">
            No team members assigned yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {project.members.map((member) => (
              <div
                key={member.user.id}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-4"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">
                  {member.user.name.slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {member.user.name}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {member.user.email}
                  </p>
                  <p className="mt-1 text-xs font-medium text-violet-600">
                    {member.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


{/* Project Task Board */}
<button
  onClick={() =>
    router.push(`/dashboard/projects/${projectId}/tasks`)
  }
  className="group flex w-full items-center justify-between rounded-2xl border border-violet-200 bg-violet-50/40 p-6 text-left transition hover:border-violet-400 hover:bg-violet-50"
>
  <div className="flex items-center gap-4">
    <div className="rounded-xl bg-white p-3 text-violet-600 shadow-sm">
      <FolderKanban size={24} />
    </div>

    <div>
      <h2 className="font-bold text-slate-900">
        Project Task Board
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Manage tasks, assignments, deadlines and progress.
      </p>

      <p className="mt-2 text-xs font-medium text-violet-600">
        {project._count?.tasks ?? 0} tasks in this project
      </p>
    </div>
  </div>

  <span className="text-sm font-semibold text-violet-600 transition group-hover:translate-x-1">
    Open Board →
  </span>
</button>


      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Edit Project
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Update project details and team assignments.
                </p>
              </div>

              <button
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
                aria-label="Close edit form"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveProject} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Project Name *
                </label>
                <input
                  required
                  maxLength={150}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as ProjectStatus)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="PLANNING">Planning</option>
                    <option value="ACTIVE">Active</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="">No department</option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Project Manager
                </label>
                <select
                  value={projectManagerId}
                  onChange={(e) => setProjectManagerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  <option value="">No manager</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Team Members
                </label>

                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                  {teamMembers.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-violet-50"
                    >
                      <input
                        type="checkbox"
                        checked={memberIds.includes(member.id)}
                        onChange={() => toggleMember(member.id)}
                        className="h-4 w-4 accent-violet-600"
                      />
                      <span className="flex-1 text-sm text-slate-700">
                        {member.name}
                      </span>
                      <span className="text-xs text-slate-400">
                        {member.role}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Due Date
                  </label>
                  <input
                    type="date"
                    min={startDate || undefined}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setEditing(false);
                    setError("");
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
