
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  CalendarDays,
  UserRound,
  MoreHorizontal,
  X,
  Loader2,
  Trash2,
  Pencil,
  Check,
  AlertCircle,
  ClipboardList,
} from "lucide-react";

type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "COMPLETED";
type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Member = {
  id: string;
  name: string;
  email: string;
};

type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assignedTo: Member | null;
  createdBy: Member;
  project?: {
    id: string;
    name: string;
  };
  createdAt: string;
};

type Project = {
  id: string;
  name: string;
  members: {
    user: Member;
    role: string;
  }[];
};

const columns: {
  id: TaskStatus;
  title: string;
  color: string;
  dot: string;
}[] = [
  {
    id: "TODO",
    title: "To Do",
    color: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },
  {
    id: "IN_PROGRESS",
    title: "In Progress",
    color: "bg-orange-50 text-orange-700",
    dot: "bg-orange-500",
  },
  {
    id: "IN_REVIEW",
    title: "In Review",
    color: "bg-violet-50 text-violet-700",
    dot: "bg-violet-500",
  },
  {
    id: "COMPLETED",
    title: "Completed",
    color: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
];

const priorityStyles: Record<TaskPriority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-50 text-blue-600",
  HIGH: "bg-orange-50 text-orange-600",
  URGENT: "bg-red-50 text-red-600",
};

async function readApiResponse<T>(response: Response, endpoint: string): Promise<T> {
  const text = await response.text();

  let data: unknown;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `${endpoint} returned invalid JSON. HTTP ${response.status}.`,
    );
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data
        ? String(data.message)
        : `HTTP ${response.status}`;

    throw new Error(`${endpoint}: ${message}`);
  }

  return data as T;
}

function formatDate(value: string | null) {
  if (!value) return "No deadline";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function dateForInput(value: string | null) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export default function ProjectTasksPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [assignedToId, setAssignedToId] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);

  const members = useMemo(
    () => project?.members?.map((item) => item.user) ?? [],
    [project],
  );

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [projectResponse, tasksResponse] = await Promise.all([
        fetch(`/api/projects/${projectId}`, { cache: "no-store" }),
        fetch("/api/tasks", {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          }),
      ]);

      const [projectData, tasksData] = await Promise.all([
        readApiResponse<Project>(projectResponse, "Project API"),
        readApiResponse<Task[]>(tasksResponse, "Tasks API"),
      ]);

      if (!Array.isArray(tasksData)) {
        throw new Error("Tasks API returned an unexpected data format.");
      }

      setProject(projectData);
      setTasks(tasksData.filter((task) => task.projectId === projectId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load task board.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) =>
      task.title.toLowerCase().includes(search.toLowerCase()),
    );
  }, [tasks, search]);

  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED",
  ).length;

  const progress = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  function resetForm() {
    setTitle("");
    setDescription("");
    setStatus("TODO");
    setPriority("MEDIUM");
    setAssignedToId("");
    setDueDate("");
    setEditingTask(null);
  }

  function openCreateModal() {
    resetForm();
    setError("");
    setShowModal(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status);
    setPriority(task.priority);
    setAssignedToId(task.assignedTo?.id || "");
    setDueDate(dateForInput(task.dueDate));
    setError("");
    setMenuTaskId(null);
    setShowModal(true);
  }

  async function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      ...(editingTask ? {} : { projectId }),
      title: title.trim(),
      description: description.trim() || null,
      status,
      priority,
      assignedToId: assignedToId || null,
      dueDate: dueDate || null,
    };

    try {
      const response = await fetch(
        editingTask
          ? `/api/tasks/${editingTask.id}`
          : "/api/tasks",
        {
          method: editingTask ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      await readApiResponse<Task>(
        response,
        editingTask ? "Update Task API" : "Create Task API",
      );

      setShowModal(false);
      resetForm();
      await loadBoard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save task.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateTaskStatus(task: Task, newStatus: TaskStatus) {
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      await readApiResponse<Task>(response, "Update Task Status API");
      await loadBoard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update task status.",
      );
    }
  }

  async function deleteTask(task: Task) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`,
    );

    if (!confirmed) return;

    setMenuTaskId(null);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });

      await readApiResponse<{ message: string }>(
        response,
        "Delete Task API",
      );

      await loadBoard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete task.",
      );
    }
  }

  return (
    <div className="space-y-7 pb-10 text-slate-800">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push(`/dashboard/projects/${projectId}`)}
          className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-600"
        >
          <ArrowLeft size={17} />
          Back to Project
        </button>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
              Workspace / Projects / {project?.name || "Project"} / Tasks
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Task Board
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Organize and track your project work.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            <Plus size={18} />
            Create Task
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Tasks</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : tasks.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Completed Tasks</p>
          <p className="mt-3 text-3xl font-bold text-emerald-600">
            {loading ? "—" : completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Project Progress</p>
            <span className="text-sm font-bold text-violet-600">
              {loading ? "—" : `${progress}%`}
            </span>
          </div>

          <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-violet-400"
        />
      </div>

      {/* Board */}
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-2xl bg-white">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <Loader2 className="animate-spin text-violet-600" size={22} />
            Loading task board...
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
          {columns.map((column) => {
            const columnTasks = filteredTasks.filter(
              (task) => task.status === column.id,
            );

            return (
              <div
                key={column.id}
                className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/80 p-3"
              >
                <div className="mb-4 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                    <h2 className="text-sm font-bold text-slate-800">
                      {column.title}
                    </h2>
                  </div>

                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-500">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-md px-2 py-1 text-[10px] font-bold ${priorityStyles[task.priority]}`}
                        >
                          {task.priority}
                        </span>

                        <div className="relative">
                          <button
                            onClick={() =>
                              setMenuTaskId(
                                menuTaskId === task.id ? null : task.id,
                              )
                            }
                            aria-label="Task options"
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                          >
                            <MoreHorizontal size={18} />
                          </button>

                          {menuTaskId === task.id && (
                            <div className="absolute right-0 top-8 z-20 w-36 rounded-xl border border-slate-100 bg-white p-1 shadow-xl">
                              <button
                                onClick={() => openEditModal(task)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-600 hover:bg-violet-50"
                              >
                                <Pencil size={14} />
                                Edit task
                              </button>

                              <button
                                onClick={() => deleteTask(task)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                              >
                                <Trash2 size={14} />
                                Delete task
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-3 text-sm font-bold leading-5 text-slate-800">
                        {task.title}
                      </h3>

                      {task.description && (
                        <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-400">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <CalendarDays size={14} />
                          {formatDate(task.dueDate)}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <UserRound size={14} />
                          <span className="truncate">
                            {task.assignedTo?.name || "Unassigned"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Move task
                        </label>

                        <select
                          value={task.status}
                          onChange={(e) =>
                            updateTaskStatus(
                              task,
                              e.target.value as TaskStatus,
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-medium text-slate-600 outline-none focus:border-violet-400"
                        >
                          {columns.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}

                  {columnTasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-8 text-center">
                      <ClipboardList
                        size={22}
                        className="mx-auto text-slate-300"
                      />
                      <p className="mt-2 text-xs text-slate-400">
                        No tasks here
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setStatus(column.id);
                      openCreateModal();
                      setStatus(column.id);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 py-3 text-xs font-semibold text-slate-400 transition hover:border-violet-300 hover:bg-white hover:text-violet-600"
                  >
                    <Plus size={15} />
                    Add Task
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Add task details and assign team members.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  setError("");
                  resetForm();
                }}
                aria-label="Close form"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveTask} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Task Title *
                </label>
                <input
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Design homepage"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what needs to be done..."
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
                      setStatus(e.target.value as TaskStatus)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    {columns.map((column) => (
                      <option key={column.id} value={column.id}>
                        {column.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TaskPriority)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Assign To
                </label>
                <select
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    setError("");
                    resetForm();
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
                    <Check size={17} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingTask
                      ? "Save Changes"
                      : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
