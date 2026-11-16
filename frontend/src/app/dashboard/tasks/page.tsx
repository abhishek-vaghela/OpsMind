

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {

  Search,

  Plus,

  ListTodo,

  Clock3,

  CheckCircle2,

  AlertCircle,

  CalendarDays,

  LayoutGrid,

  List,

  MoreHorizontal,

  RefreshCw,

  X,

} from "lucide-react";

type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "COMPLETED";

type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Project = {

  id: string;

  name: string;

};

type TaskSubmission = {
  id: string;
  completionNotes: string;
  status: "PENDING" | "APPROVED" | "CHANGES_REQUESTED";
  submittedAt: string;
  feedback?: string | null;
};

type Task = {

  id: string;

  title: string;

  description?: string | null;

  status: TaskStatus;

  priority: TaskPriority;

  dueDate?: string | null;

  projectId: string;

  project?: Project;

  assignedTo?: {

    id: string;

    name: string;

    email: string;

  } | null;

  createdBy?: {

    id: string;

    name: string;

    email: string;

  };

  submissions?: TaskSubmission[];

};

const statuses: { id: TaskStatus; label: string }[] = [

  { id: "TODO", label: "To Do" },

  { id: "IN_PROGRESS", label: "In Progress" },

  { id: "IN_REVIEW", label: "In Review" },

  { id: "COMPLETED", label: "Completed" },

];

const priorityStyles: Record<TaskPriority, string> = {

  LOW: "bg-slate-100 text-slate-600",

  MEDIUM: "bg-blue-50 text-blue-600",

  HIGH: "bg-orange-50 text-orange-600",

  URGENT: "bg-red-50 text-red-600",

};

const statusStyles: Record<TaskStatus, string> = {

  TODO: "bg-slate-100 text-slate-600",

  IN_PROGRESS: "bg-blue-50 text-blue-600",

  IN_REVIEW: "bg-purple-50 text-purple-600",

  COMPLETED: "bg-emerald-50 text-emerald-600",

};

const fieldStyle: React.CSSProperties = {

  color: "#1e293b",

  backgroundColor: "#ffffff",

  WebkitTextFillColor: "#1e293b",

  caretColor: "#7c3aed",

  colorScheme: "light",

  opacity: 1,

};

async function readResponse(response: Response) {

  const text = await response.text();

  let data: any = {};

  try {

    data = text ? JSON.parse(text) : {};

  } catch {

    data = { message: text };

  }

  if (!response.ok) {

    throw new Error(

      data.message || `Request failed (${response.status})`,

    );

  }

  return data;

}

function getArray<T>(data: any, key: string): T[] {

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.[key])) return data[key];

  return [];

}

export default function TasksPage() {

  const [tasks, setTasks] = useState<Task[]>([]);

  const [projects, setProjects] = useState<Project[]>([]);

  const [loading, setLoading] = useState(true);

  const [loadingProjects, setLoadingProjects] = useState(false);

  const [saving, setSaving] = useState(false);
  const [reviewingSubmissionId, setReviewingSubmissionId] = useState<string | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [view, setView] = useState<"LIST" | "BOARD">("LIST");

  const [showModal, setShowModal] = useState(false);

  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [form, setForm] = useState({

    title: "",

    description: "",

    projectId: "",

    status: "TODO" as TaskStatus,

    priority: "MEDIUM" as TaskPriority,

    assignedToId: "",

    dueDate: "",

  });

  const loadTasks = useCallback(async () => {

    try {

      setError("");

      const response = await fetch("/api/tasks", {

        cache: "no-store",

        credentials: "include",

      });

      const data = await readResponse(response);

      setTasks(getArray<Task>(data, "tasks"));

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to load tasks.",

      );

    } finally {

      setLoading(false);

    }

  }, []);

  const loadProjects = useCallback(async () => {

    try {

      setLoadingProjects(true);

      const response = await fetch("/api/projects", {

        cache: "no-store",

        credentials: "include",

      });

      const data = await readResponse(response);

      setProjects(getArray<Project>(data, "projects"));

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to load projects.",

      );

    } finally {

      setLoadingProjects(false);

    }

  }, []);

  useEffect(() => {

    loadTasks();

    loadProjects();

  }, [loadTasks, loadProjects]);

  const pendingReviews = useMemo(
    () =>
      tasks
        .map((task) => ({
          task,
          submission: task.submissions?.[0],
        }))
        .filter(
          (item) =>
            item.task.status === "IN_REVIEW" &&
            item.submission?.status === "PENDING",
        ),
    [tasks],
  );

  const filteredTasks = useMemo(() => {

    return tasks.filter((task) => {

      const query = search.toLowerCase();

      const matchesSearch =

        task.title.toLowerCase().includes(query) ||

        (task.project?.name || "").toLowerCase().includes(query);

      const matchesStatus =

        statusFilter === "ALL" || task.status === statusFilter;

      const matchesPriority =

        priorityFilter === "ALL" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;

    });

  }, [tasks, search, statusFilter, priorityFilter]);

  const stats = useMemo(

    () => [

      {

        label: "Total Tasks",

        value: tasks.length,

        icon: ListTodo,

        color: "bg-violet-100 text-violet-600",

      },

      {

        label: "In Progress",

        value: tasks.filter((t) => t.status === "IN_PROGRESS").length,

        icon: Clock3,

        color: "bg-blue-100 text-blue-600",

      },

      {

        label: "Completed",

        value: tasks.filter((t) => t.status === "COMPLETED").length,

        icon: CheckCircle2,

        color: "bg-emerald-100 text-emerald-600",

      },

      {

        label: "Urgent",

        value: tasks.filter((t) => t.priority === "URGENT").length,

        icon: AlertCircle,

        color: "bg-red-100 text-red-600",

      },

    ],

    [tasks],

  );

  function openCreateModal() {

    setEditingTask(null);

    setForm({

      title: "",

      description: "",

      projectId: "",

      status: "TODO",

      priority: "MEDIUM",

      assignedToId: "",

      dueDate: "",

    });

    setError("");

    setShowModal(true);

  }

  function openEditModal(task: Task) {

    setEditingTask(task);

    setForm({

      title: task.title,

      description: task.description || "",

      projectId: task.projectId,

      status: task.status,

      priority: task.priority,

      assignedToId: task.assignedTo?.id || "",

      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",

    });

    setError("");

    setShowModal(true);

  }

  async function saveTask(event: React.FormEvent<HTMLFormElement>) {

    event.preventDefault();

    if (!form.title.trim()) return;

    if (!editingTask && !form.projectId) {

      setError("Please select a project.");

      return;

    }

    try {

      setSaving(true);

      setError("");

      const payload = {

        title: form.title.trim(),

        description: form.description.trim() || undefined,

        ...(editingTask ? {} : { projectId: form.projectId }),

        status: form.status,

        priority: form.priority,

        assignedToId: form.assignedToId || null,

        dueDate: form.dueDate || null,

      };

      const response = await fetch(

        editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",

        {

          method: editingTask ? "PATCH" : "POST",

          headers: {

            "Content-Type": "application/json",

          },

          credentials: "include",

          body: JSON.stringify(payload),

        },

      );

      await readResponse(response);

      setShowModal(false);

      await loadTasks();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to save task.",

      );

    } finally {

      setSaving(false);

    }

  }

  async function deleteTask(id: string) {

    if (!window.confirm("Are you sure you want to delete this task?")) {

      return;

    }

    try {

      setError("");

      const response = await fetch(`/api/tasks/${id}`, {

        method: "DELETE",

        credentials: "include",

      });

      await readResponse(response);

      await loadTasks();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to delete task.",

      );

    }

  }

  async function reviewSubmission(
    task: Task,
    submission: TaskSubmission,
    status: "APPROVED" | "CHANGES_REQUESTED",
  ) {
    const feedback = (reviewFeedback[submission.id] || "").trim();

    if (status === "CHANGES_REQUESTED" && !feedback) {
      setError("Please add feedback before requesting changes.");
      return;
    }

    try {
      setReviewingSubmissionId(submission.id);
      setError("");

      const response = await fetch(
        `/api/tasks/${encodeURIComponent(task.id)}/submissions/${encodeURIComponent(submission.id)}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            status,
            ...(feedback ? { feedback } : {}),
          }),
        },
      );

      await readResponse(response);

      setReviewFeedback((current) => {
        const next = { ...current };
        delete next[submission.id];
        return next;
      });

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to review submission.",
      );
    } finally {
      setReviewingSubmissionId(null);
    }
  }

  async function updateStatus(id: string, status: TaskStatus) {

    try {

      setError("");

      const response = await fetch(`/api/tasks/${id}`, {

        method: "PATCH",

        headers: {

          "Content-Type": "application/json",

        },

        credentials: "include",

        body: JSON.stringify({ status }),

      });

      await readResponse(response);

      await loadTasks();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to update status.",

      );

    }

  }

  return (

    <div className="min-h-full space-y-7 bg-[#f8f7fc] p-5 sm:p-8">

      {/* Page header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <p className="mb-2 text-sm font-medium text-violet-600">

            Workspace / Tasks

          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-800">

            Tasks

          </h1>

          <p className="mt-2 text-sm text-slate-500">

            Manage and track all your tasks across projects.

          </p>

        </div>

        <div className="flex gap-2">

          <button

onClick={() => {

              loadTasks();

              loadProjects();

            }}

className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"

          >

            <RefreshCw size={16} />

            Refresh

          </button>

          <button

onClick={openCreateModal}

className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700"

          >

            <Plus size={18} />

            Create Task

          </button>

        </div>

      </div>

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

                <div>

                  <p className="text-sm text-slate-500">

                    {stat.label}

                  </p>

                  <h2 className="mt-2 text-3xl font-bold text-slate-800">

                    {stat.value}

                  </h2>

                </div>

                <div className={`rounded-xl p-3 ${stat.color}`}>

                  <Icon size={22} />

                </div>

              </div>

            </div>

          );

        })}

      </div>

      {/* Pending Reviews */}
      <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">Pending Reviews</h2>
              <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">
                {pendingReviews.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Review work submitted by employees and approve it or request changes.
            </p>
          </div>
          <button
            type="button"
            onClick={loadTasks}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:self-auto"
          >
            <RefreshCw size={15} />
            Refresh reviews
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading pending reviews...</div>
        ) : pendingReviews.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="mx-auto mb-3 text-emerald-500" size={32} />
            <h3 className="font-semibold text-slate-800">No pending reviews</h3>
            <p className="mt-1 text-sm text-slate-500">
              Employee submissions waiting for approval will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingReviews.map(({ task, submission }) => {
              if (!submission) return null;
              const isReviewing = reviewingSubmissionId === submission.id;

              return (
                <article key={submission.id} className="space-y-4 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-800">{task.title}</h3>
                        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                          Awaiting review
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {task.project?.name || "No project"} · Submitted by {task.assignedTo?.name || "Assigned employee"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Submitted {new Date(submission.submittedAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`self-start rounded-lg px-2.5 py-1.5 text-xs font-semibold ${priorityStyles[task.priority]}`}>
                      {task.priority}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Employee completion notes
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {submission.completionNotes}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <label htmlFor={`review-feedback-${submission.id}`} className="block text-sm font-medium text-slate-700">
                      Feedback <span className="text-xs font-normal text-slate-400">(required when requesting changes)</span>
                    </label>
                    <textarea
                      id={`review-feedback-${submission.id}`}
                      value={reviewFeedback[submission.id] || ""}
                      onChange={(event) =>
                        setReviewFeedback((current) => ({
                          ...current,
                          [submission.id]: event.target.value,
                        }))
                      }
                      rows={3}
                      placeholder="Write feedback for the employee..."
                      className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                    />
                    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">

                      <button

                        type="button"

                        disabled={isReviewing}

                        onClick={() => reviewSubmission(task, submission, "CHANGES_REQUESTED")}

                        style={{ color: "#111827", backgroundColor: "#FDE68A", opacity: 1 }}

                        className="flex min-h-12 w-full w-full items-center justify-center gap-2 rounded-xl border border-amber-300 px-5 py-3 text-sm font-bold shadow-sm transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed"

                      >

                        <X size={17} color="#111827" />

                        {isReviewing ? "Processing..." : "Request Changes"}

                      </button>

                      <button

                        type="button"

                        disabled={isReviewing}

                        onClick={() => reviewSubmission(task, submission, "APPROVED")}

                        style={{ color: "#111827", backgroundColor: "#DDD6FE", opacity: 1 }}

                        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-violet-300 px-5 py-3 text-sm font-bold shadow-sm transition hover:bg-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed"

                      >

                        <CheckCircle2 size={17} color="#111827" />

                        {isReviewing ? "Processing..." : "Approve"}

                      </button>

                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Error */}

      {error && (

        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

          <span>{error}</span>

          <button onClick={() => setError("")}>

            <X size={18} />

          </button>

        </div>

      )}

      {/* Task table and filters */}

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">

          <div className="relative w-full lg:max-w-sm">

            <Search

size={18}

className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400"

            />

            <input

type="text"

value={search}

onChange={(e) => setSearch(e.target.value)}

placeholder="Search tasks or projects..."

style={{

                ...fieldStyle,

                paddingLeft: "46px",

                paddingRight: "16px",

                boxSizing: "border-box",

              }}

className="block h-12 w-full rounded-xl border border-slate-200 text-sm placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

            />

          </div>

          <div className="flex flex-wrap items-center gap-2">

            <select

value={statusFilter}

onChange={(e) => setStatusFilter(e.target.value)}

style={fieldStyle}

className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-400"

            >

              <option value="ALL">All statuses</option>

              {statuses.map((s) => (

                <option key={s.id} value={s.id}>

                  {s.label}

                </option>

              ))}

            </select>

            <select

value={priorityFilter}

onChange={(e) => setPriorityFilter(e.target.value)}

style={fieldStyle}

className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-400"

            >

              <option value="ALL">All priorities</option>

              {(["LOW", "MEDIUM", "HIGH", "URGENT"] as TaskPriority[]).map(

                (p) => (

                  <option key={p} value={p}>

                    {p}

                  </option>

                ),

              )}

            </select>

            <div className="flex rounded-xl border border-slate-200 p-1">

              <button

onClick={() => setView("LIST")}

className={`rounded-lg p-2 ${

                  view === "LIST"

                    ? "bg-violet-100 text-violet-700"

                    : "text-slate-400"

                }`}

aria-label="List view"

              >

                <List size={18} />

              </button>

              <button

onClick={() => setView("BOARD")}

className={`rounded-lg p-2 ${

                  view === "BOARD"

                    ? "bg-violet-100 text-violet-700"

                    : "text-slate-400"

                }`}

aria-label="Board view"

              >

                <LayoutGrid size={18} />

              </button>

            </div>

          </div>

        </div>

        {/* Loading */}

        {loading ? (

          <div className="p-16 text-center text-sm text-slate-500">

            Loading tasks...

          </div>

        ) : filteredTasks.length === 0 ? (

          <div className="p-16 text-center">

            <ListTodo

className="mx-auto mb-4 text-violet-400"

size={40}

            />

            <h3 className="font-semibold text-slate-800">

              No tasks found

            </h3>

            <p className="mt-2 text-sm text-slate-500">

              Try changing your filters or create a new task.

            </p>

          </div>

        ) : view === "LIST" ? (

/* List view */

          <div className="w-full overflow-x-auto">

            <table className="w-full min-w-[1100px] table-fixed text-left">

              <colgroup>

                <col style={{ width: "260px" }} />

                <col style={{ width: "160px" }} />

                <col style={{ width: "190px" }} />

                <col style={{ width: "130px" }} />

                <col style={{ width: "160px" }} />

                <col style={{ width: "130px" }} />

                <col style={{ width: "120px" }} />

              </colgroup>

              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">

                <tr>

                  <th

className="py-4 text-left font-semibold"

style={{ paddingLeft: "28px", paddingRight: "20px" }}

                  >

                    Task

                  </th>

                  <th className="px-6 py-4 font-semibold">Project</th>

                  <th className="px-6 py-4 font-semibold">Assignee</th>

                  <th className="px-6 py-4 font-semibold">Priority</th>

                  <th className="px-6 py-4 font-semibold">Status</th>

                  <th className="px-6 py-4 font-semibold">Due date</th>

                  <th className="px-6 py-4 font-semibold">Actions</th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredTasks.map((task) => (

                  <tr

key={task.id}

className="hover:bg-violet-50/30"

                  >

                    <td

className="py-5 align-middle"

style={{

                        paddingLeft: "28px",

                        paddingRight: "20px",

                      }}

                    >

                      <div className="flex min-w-0 flex-col gap-1">

                        <p className="text-sm font-semibold leading-5 text-slate-800">

                          {task.title}

                        </p>

                        {task.description && (

                          <p className="text-xs leading-5 text-slate-400">

                            {task.description}

                          </p>

                        )}

                      </div>

                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">

                      {task.project?.name || "—"}

                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">

                      {task.assignedTo?.name || "Unassigned"}

                    </td>

                    <td className="px-6 py-4">

                      <span

className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${priorityStyles[task.priority]}`}

                      >

                        {task.priority}

                      </span>

                    </td>

                    <td className="px-6 py-4">

                      <select

value={task.status}

onChange={(e) =>

                          updateStatus(

                            task.id,

                            e.target.value as TaskStatus,

                          )

                        }

style={{

                          color: "#1e293b",

                          colorScheme: "light",

                        }}

className={`rounded-lg border-0 px-2.5 py-2 text-xs font-semibold outline-none ${statusStyles[task.status]}`}

                      >

                        {statuses.map((s) => (

                          <option key={s.id} value={s.id}>

                            {s.label}

                          </option>

                        ))}

                      </select>

                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">

                      {task.dueDate

                        ? new Date(task.dueDate).toLocaleDateString()

                        : "—"}

                    </td>

                    <td className="px-6 py-4">

                      <div className="flex gap-2">

                        <button

onClick={() => openEditModal(task)}

className="text-xs font-semibold text-violet-600 hover:text-violet-800"

                        >

                          Edit

                        </button>

                        <button

onClick={() => deleteTask(task.id)}

className="text-xs font-semibold text-red-500 hover:text-red-700"

                        >

                          Delete

                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

/* Kanban board */

          <div className="grid grid-cols-1 gap-5 bg-slate-50/60 p-5 lg:grid-cols-4">

            {statuses.map((status) => {

              const columnTasks = filteredTasks.filter(

                (t) => t.status === status.id,

              );

              return (

                <div key={status.id} className="min-w-0">

                  <div className="mb-4 flex items-center justify-between">

                    <h3 className="font-semibold text-slate-700">

                      {status.label}

                    </h3>

                    <span className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-500">

                      {columnTasks.length}

                    </span>

                  </div>

                  <div className="space-y-3">

                    {columnTasks.map((task) => (

                      <div

key={task.id}

className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm"

                      >

                        <div className="flex items-start justify-between gap-2">

                          <h4 className="font-semibold text-slate-800">

                            {task.title}

                          </h4>

                          <button

onClick={() => openEditModal(task)}

className="text-slate-400 hover:text-violet-600"

                          >

                            <MoreHorizontal size={19} />

                          </button>

                        </div>

                        <p className="mt-2 text-xs text-slate-500">

                          {task.project?.name || "No project"}

                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                          <span

className={`rounded-lg px-2 py-1 text-xs font-semibold ${priorityStyles[task.priority]}`}

                          >

                            {task.priority}

                          </span>

                          {task.dueDate && (

                            <span className="flex items-center gap-1 text-xs text-slate-400">

                              <CalendarDays size={13} />

                              {new Date(task.dueDate).toLocaleDateString()}

                            </span>

                          )}

                        </div>

                        <select

value={task.status}

onChange={(e) =>

                            updateStatus(

                              task.id,

                              e.target.value as TaskStatus,

                            )

                          }

style={fieldStyle}

className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"

                        >

                          {statuses.map((s) => (

                            <option key={s.id} value={s.id}>

                              {s.label}

                            </option>

                          ))}

                        </select>

                        <button

onClick={() => deleteTask(task.id)}

className="mt-3 text-xs font-medium text-red-500 hover:text-red-700"

                        >

                          Delete task

                        </button>

                      </div>

                    ))}

                    {columnTasks.length === 0 && (

                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">

                        No tasks

                      </div>

                    )}

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </section>

      {/* Create / Edit modal */}

      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="my-auto w-full max-w-xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">

              <div>

                <h2 className="text-xl font-bold text-slate-800">

                  {editingTask ? "Edit Task" : "Create Task"}

                </h2>

                <p className="mt-1 text-sm text-slate-500">

                  Enter the task details below.

                </p>

              </div>

              <button

type="button"

onClick={() => setShowModal(false)}

className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"

              >

                <X size={20} />

              </button>

            </div>

            <form onSubmit={saveTask} className="space-y-5">

              {/* Title */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">

                  Task Title <span className="text-red-500">*</span>

                </label>

                <input

required

type="text"

value={form.title}

onChange={(e) =>

                    setForm({ ...form, title: e.target.value })

                  }

placeholder="Enter task title"

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

                />

              </div>

              {/* Description */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">

                  Description

                </label>

                <textarea

value={form.description}

onChange={(e) =>

                    setForm({ ...form, description: e.target.value })

                  }

rows={4}

placeholder="Describe the task..."

style={fieldStyle}

className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

                />

              </div>

              {/* Project */}

              {!editingTask && (

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">

                    Select Project <span className="text-red-500">*</span>

                  </label>

                  <select

required

value={form.projectId}

onChange={(e) =>

                      setForm({ ...form, projectId: e.target.value })

                    }

disabled={loadingProjects || projects.length === 0}

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-100"

                  >

                    <option value="">

                      {loadingProjects

                        ? "Loading projects..."

                        : projects.length === 0

                          ? "No projects available"

                          : "Choose a project"}

                    </option>

                    {projects.map((project) => (

                      <option

key={project.id}

value={project.id}

style={fieldStyle}

                      >

                        {project.name}

                      </option>

                    ))}

                  </select>

                  {projects.length === 0 && !loadingProjects && (

                    <p className="mt-2 text-xs text-amber-600">

                      No projects available. Create a project first.

                    </p>

                  )}

                </div>

              )}

              {/* Status and priority */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">

                    Status

                  </label>

                  <select

value={form.status}

onChange={(e) =>

                      setForm({

                        ...form,

                        status: e.target.value as TaskStatus,

                      })

                    }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

                  >

                    {statuses.map((s) => (

                      <option

key={s.id}

value={s.id}

style={fieldStyle}

                      >

                        {s.label}

                      </option>

                    ))}

                  </select>

                </div>

                <div>

                  <label className="mb-2 block text-sm font-semibold text-slate-700">

                    Priority

                  </label>

                  <select

value={form.priority}

onChange={(e) =>

                      setForm({

                        ...form,

                        priority: e.target.value as TaskPriority,

                      })

                    }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

                  >

                    {(["LOW", "MEDIUM", "HIGH", "URGENT"] as TaskPriority[]).map(

                      (p) => (

                        <option

key={p}

value={p}

style={fieldStyle}

                        >

                          {p}

                        </option>

                      ),

                    )}

                  </select>

                </div>

              </div>

              {/* Due date */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">

                  Due Date

                </label>

                <input

type="date"

value={form.dueDate}

onChange={(e) =>

                    setForm({ ...form, dueDate: e.target.value })

                  }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"

                />

              </div>

              {/* Footer */}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">

                <button

type="button"

onClick={() => setShowModal(false)}

className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"

                >

                  Cancel

                </button>

                <button

type="submit"

disabled={saving}

className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-100 disabled:!text-black disabled:[&_*]:!text-black"

                >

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
