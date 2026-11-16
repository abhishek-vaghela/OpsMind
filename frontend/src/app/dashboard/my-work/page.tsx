"use client";


import { useCallback, useEffect, useMemo, useState } from "react";

import {

  Search,

  RefreshCw,

  ListTodo,

  Clock3,

  CheckCircle2,

  AlertCircle,

  CalendarDays,

  BriefcaseBusiness,
  Pencil,



  X,
  Send,

} from "lucide-react";


type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "COMPLETED";

type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";


type SubmissionStatus = "PENDING" | "APPROVED" | "CHANGES_REQUESTED";

type TaskSubmission = {
  id: string;
  completionNotes: string;
  feedback?: string | null;
  status: SubmissionStatus;
  submittedAt: string;
  reviewedAt?: string | null;
};

type Task = {

  id: string;

  title: string;

  description?: string | null;

  status: TaskStatus;

  priority: TaskPriority;

  dueDate?: string | null;
  submissions?: TaskSubmission[];

  project?: {

    id: string;

    name: string;

  };

};


type Tab = "ALL" | "TODAY" | "UPCOMING" | "COMPLETED";


const tabs: { id: Tab; label: string }[] = [

  { id: "ALL", label: "All Tasks" },

  { id: "TODAY", label: "Today" },

  { id: "UPCOMING", label: "Upcoming" },

  { id: "COMPLETED", label: "Completed" },

];


const statuses: { id: TaskStatus; label: string }[] = [

  { id: "TODO", label: "To Do" },

  { id: "IN_PROGRESS", label: "In Progress" },

  { id: "IN_REVIEW", label: "In Review" },

  { id: "COMPLETED", label: "Completed" },

];


const priorities: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];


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

  colorScheme: "light",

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

    throw new Error(data.message || `Request failed (${response.status})`);

  }


  return data;

}


function getTasks(data: any): Task[] {

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.tasks)) return data.tasks;

  return [];

}


function dateKey(date: Date) {

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");


  return `${year}-${month}-${day}`;

}


function formatDate(value?: string | null) {

  if (!value) return "No deadline";


  const date = new Date(value);


  if (Number.isNaN(date.getTime())) return "Invalid date";


  return date.toLocaleDateString("en-US", {

    month: "short",

    day: "numeric",

    year: "numeric",

  });

}


function getDateInputValue(value?: string | null) {

  if (!value) return "";

  return value.slice(0, 10);

}


export default function MyWorkPage() {

  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);

  const [updatingId, setUpdatingId] = useState("");

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const [isEditing, setIsEditing] = useState(false);


  const [editForm, setEditForm] = useState({

    title: "",

    description: "",

    priority: "MEDIUM" as TaskPriority,

    dueDate: "",

  });


  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [activeTab, setActiveTab] = useState<Tab>("ALL");

  const [today, setToday] = useState("");
  const [userRole, setUserRole] = useState<string>("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isEmployee = userRole === "EMPLOYEE";
  const canManage = ["OWNER", "ADMIN", "MANAGER"].includes(userRole);


  useEffect(() => {

    setToday(dateKey(new Date()));

  }, []);


  const loadTasks = useCallback(async () => {

    try {

      setError("");


      const meResponse = await fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "include",
      });
      if (meResponse.ok) {
        const me = await meResponse.json();
        setUserRole(me?.role ?? me?.user?.role ?? "");
      }

      const response = await fetch("/api/tasks/my-work", {

        cache: "no-store",

        credentials: "include",

      });


      const data = await readResponse(response);

      setTasks(getTasks(data));

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to load your tasks.",

      );

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    loadTasks();

  }, [loadTasks]);


  const stats = useMemo(() => {

    const pending = tasks.filter((task) => task.status === "TODO").length;

    const completed = tasks.filter(

      (task) => task.status === "COMPLETED",

    ).length;


    const overdue = tasks.filter(

      (task) =>

        task.status !== "COMPLETED" &&

        task.dueDate &&

        today &&

        task.dueDate.slice(0, 10) < today,

    ).length;


    return [

      {

        label: "Assigned to me",

        value: tasks.length,

        icon: ListTodo,

        style: "bg-violet-100 text-violet-600",

      },

      {

        label: "To Do",

        value: pending,

        icon: Clock3,

        style: "bg-blue-100 text-blue-600",

      },

      {

        label: "Completed",

        value: completed,

        icon: CheckCircle2,

        style: "bg-emerald-100 text-emerald-600",

      },

      {

        label: "Overdue",

        value: overdue,

        icon: AlertCircle,

        style: "bg-red-100 text-red-600",

      },

    ];

  }, [tasks, today]);


  const filteredTasks = useMemo(() => {

    return tasks.filter((task) => {

      const query = search.toLowerCase();


      const matchesSearch =

        task.title.toLowerCase().includes(query) ||

        (task.project?.name || "").toLowerCase().includes(query);


      const dueDate = task.dueDate?.slice(0, 10);


      let matchesTab = true;


      if (activeTab === "TODAY") {

        matchesTab =

          task.status !== "COMPLETED" && dueDate === today;

      }


      if (activeTab === "UPCOMING") {

        matchesTab =

          task.status !== "COMPLETED" &&

          !!dueDate &&

          !!today &&

          dueDate > today;

      }


      if (activeTab === "COMPLETED") {

        matchesTab = task.status === "COMPLETED";

      }


      return matchesSearch && matchesTab;

    });

  }, [tasks, search, activeTab, today]);


  function openTask(task: Task) {

    setSelectedTask(task);

    setCompletionNotes("");

    setIsEditing(false);

    setError("");

  }


  function startEditing() {

    if (!selectedTask) return;


    setEditForm({

      title: selectedTask.title,

      description: selectedTask.description || "",

      priority: selectedTask.priority,

      dueDate: getDateInputValue(selectedTask.dueDate),

    });


    setIsEditing(true);

    setError("");

  }


  function cancelEditing() {

    setIsEditing(false);

    setError("");

  }


  async function updateStatus(id: string, status: TaskStatus) {

    try {

      setUpdatingId(id);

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


      setSelectedTask((current) =>

        current?.id === id ? { ...current, status } : current,

      );


      await loadTasks();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to update task.",

      );

    } finally {

      setUpdatingId("");

    }

  }


  async function submitForReview() {
    if (!selectedTask || !completionNotes.trim()) {
      setError("Please add completion notes before submitting.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      const response = await fetch(`/api/tasks/${selectedTask.id}/submit-for-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ completionNotes: completionNotes.trim() }),
      });
      await readResponse(response);
      setCompletionNotes("");
      await loadTasks();
      const refreshed = await fetch(`/api/tasks/${selectedTask.id}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (refreshed.ok) {
        const data = await refreshed.json();
        setSelectedTask(data?.task ?? data);
      } else {
        setSelectedTask((current) => current ? { ...current, status: "IN_REVIEW" } : current);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit task for review.");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveTaskChanges() {

    if (!selectedTask) return;


    if (!editForm.title.trim()) {

      setError("Task title is required.");

      return;

    }


    try {

      setUpdatingId(selectedTask.id);

      setError("");


      const response = await fetch(`/api/tasks/${selectedTask.id}`, {

        method: "PATCH",

        headers: {

          "Content-Type": "application/json",

        },

        credentials: "include",

        body: JSON.stringify({

          title: editForm.title.trim(),

          description: editForm.description.trim(),

          priority: editForm.priority,

          dueDate: editForm.dueDate || null,

        }),

      });


      const updatedTask = await readResponse(response);


      setSelectedTask((current) =>

        current

          ? {

              ...current,

              ...(updatedTask?.task ?? updatedTask),

            }

          : null,

      );


      setIsEditing(false);

      await loadTasks();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to save task.",

      );

    } finally {

      setUpdatingId("");

    }

  }


  return (

    <div className="min-h-full space-y-7 bg-[#f8f7fc] p-5 sm:p-8">

      {/* Header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <p className="mb-2 text-sm font-medium text-violet-600">

            Workspace / My Work

          </p>


          <h1 className="text-3xl font-bold tracking-tight text-slate-800">

            My Work

          </h1>


          <p className="mt-2 text-sm text-slate-500">

            Manage your assigned tasks and stay on top of your work.

          </p>

        </div>


        <button

onClick={loadTasks}

className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"

        >

          <RefreshCw size={16} />

          Refresh

        </button>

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

                  <p className="text-sm text-slate-500">{stat.label}</p>


                  <h2 className="mt-2 text-3xl font-bold text-slate-800">

                    {stat.value}

                  </h2>

                </div>


                <div className={`rounded-xl p-3 ${stat.style}`}>

                  <Icon size={22} />

                </div>

              </div>

            </div>

          );

        })}

      </div>


      {/* Progress */}

      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">

        <div className="mb-3 flex items-center justify-between">

          <div>

            <h2 className="font-semibold text-slate-800">

              My Completion Progress

            </h2>

            <p className="mt-1 text-xs text-slate-500">

              Based on your assigned tasks

            </p>

          </div>


          <span className="text-xl font-bold text-violet-600">

            {tasks.length

              ? Math.round(

                  (tasks.filter((t) => t.status === "COMPLETED").length /

                    tasks.length) *

                    100,

                )

              : 0}

            %

          </span>

        </div>


        <div className="h-3 overflow-hidden rounded-full bg-slate-100">

          <div

className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-400 transition-all"

style={{

              width: `${

                tasks.length

                  ? (tasks.filter((t) => t.status === "COMPLETED").length /

                      tasks.length) *

                    100

                  : 0

              }%`,

            }}

          />

        </div>

      </section>


      {/* Error */}

      {error && (

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

          {error}

        </div>

      )}


      {/* Tasks */}

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

        <div className="space-y-4 border-b border-slate-100 p-5">

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

            <div>

              <h2 className="text-lg font-bold text-slate-800">

                My Tasks

              </h2>

              <p className="mt-1 text-sm text-slate-500">

                Your personal task workspace

              </p>

            </div>


            <div className="relative w-full lg:max-w-sm">

              <Search

size={18}

className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"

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

                }}

className="h-12 w-full rounded-xl border border-slate-200 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"

              />

            </div>

          </div>


          <div className="flex flex-wrap gap-2">

            {tabs.map((tab) => (

              <button

key={tab.id}

onClick={() => setActiveTab(tab.id)}

className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${

                  activeTab === tab.id

                    ? "bg-violet-600 text-white shadow-md shadow-violet-200"

                    : "bg-slate-50 text-slate-500 hover:bg-violet-50 hover:text-violet-600"

                }`}

              >

                {tab.label}

              </button>

            ))}

          </div>

        </div>


        {/* Loading */}

        {loading ? (

          <div className="p-16 text-center text-sm text-slate-500">

            Loading your tasks...

          </div>

        ) : filteredTasks.length === 0 ? (

          <div className="p-16 text-center">

            <BriefcaseBusiness

size={42}

className="mx-auto mb-4 text-violet-400"

            />


            <h3 className="font-semibold text-slate-800">

              No tasks found

            </h3>


            <p className="mt-2 text-sm text-slate-500">

              {activeTab === "TODAY"

                ? "You have no tasks due today."

                : activeTab === "UPCOMING"

                  ? "You have no upcoming deadlines."

                  : activeTab === "COMPLETED"

                    ? "You haven't completed any tasks yet."

                    : "No tasks are currently assigned to you."}

            </p>

          </div>

        ) : (

          <div className="divide-y divide-slate-100">

            {filteredTasks.map((task) => {

              const overdue =

                task.status !== "COMPLETED" &&

                !!task.dueDate &&

                !!today &&

                task.dueDate.slice(0, 10) < today;


              return (

                <div

key={task.id}

onClick={() => openTask(task)}

role="button"

tabIndex={0}

onKeyDown={(e) => {

                    if (e.key === "Enter" || e.key === " ") {

                      e.preventDefault();

                      openTask(task);

                    }

                  }}

className="flex cursor-pointer flex-col gap-4 p-5 transition hover:bg-violet-50/50 sm:flex-row sm:items-center sm:justify-between"

                >

                  <div className="flex min-w-0 flex-1 items-start gap-3">

                    <div className="mt-1 rounded-xl bg-violet-50 p-2.5 text-violet-600">

                      <ListTodo size={19} />

                    </div>


                    <div className="min-w-0 flex-1">

                      <h3 className="font-semibold text-slate-800">

                        {task.title}

                      </h3>


                      {task.description && (

                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">

                          {task.description}

                        </p>

                      )}


                      <div className="mt-3 flex flex-wrap items-center gap-2">

                        <span className="flex items-center gap-1.5 text-xs text-slate-500">

                          <BriefcaseBusiness size={13} />

                          {task.project?.name || "No project"}

                        </span>


                        <span className="text-slate-300">•</span>


                        <span

className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${

                            priorityStyles[task.priority]

                          }`}

                        >

                          {task.priority}

                        </span>


                        <span

className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${

                            statusStyles[task.status]

                          }`}

                        >

                          {task.status.replace("_", " ")}

                        </span>

                      </div>

                    </div>

                  </div>


                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">

                    <div

className={`flex items-center gap-1.5 text-xs ${

                        overdue

                          ? "font-semibold text-red-600"

                          : "text-slate-500"

                      }`}

                    >

                      <CalendarDays size={15} />

                      {overdue ? "Overdue · " : ""}

                      {formatDate(task.dueDate)}

                    </div>


                    {canManage ? (
                      <select
                        value={task.status}
                        disabled={updatingId === task.id}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateStatus(task.id, e.target.value as TaskStatus)}
                        style={fieldStyle}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold outline-none focus:border-violet-500 disabled:opacity-50"
                      >
                        {statuses.map((status) => (
                          <option key={status.id} value={status.id}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
                        {task.status.replace("_", " ")}
                      </span>
                    )}

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </section>


      {/* Task Detail Panel */}

      {selectedTask && (

        <div

className="fixed inset-0 z-[60] flex justify-end bg-slate-950/40 backdrop-blur-sm"

onClick={() => {

            setSelectedTask(null);

            setIsEditing(false);

            setError("");

          }}

        >

          <aside

className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-2xl"

onClick={(e) => e.stopPropagation()}

          >

            {/* Panel Header */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-6">

              <div>

                <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">

                  Task Details

                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-800">

                  {isEditing ? "Edit Task" : "Overview"}

                </h2>

              </div>


              <button

onClick={() => {

                  setSelectedTask(null);

                  setIsEditing(false);

                  setError("");

                }}

className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"

aria-label="Close task details"

              >

                <X size={20} />

              </button>

            </div>


            <div className="space-y-7 p-6">

              {/* Error inside panel */}

              {error && (

                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">

                  {error}

                </div>

              )}


              {isEditing ? (

                <>

                  {/* Edit Form */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-slate-700">

                      Task Title

                    </label>


                    <input

type="text"

value={editForm.title}

onChange={(e) =>

                        setEditForm((current) => ({

                          ...current,

                          title: e.target.value,

                        }))

                      }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"

placeholder="Enter task title"

                    />

                  </div>


                  <div>

                    <label className="mb-2 block text-sm font-semibold text-slate-700">

                      Description

                    </label>


                    <textarea

rows={5}

value={editForm.description}

onChange={(e) =>

                        setEditForm((current) => ({

                          ...current,

                          description: e.target.value,

                        }))

                      }

style={fieldStyle}

className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"

placeholder="Describe the task..."

                    />

                  </div>


                  <div>

                    <label className="mb-2 block text-sm font-semibold text-slate-700">

                      Priority

                    </label>


                    <select

value={editForm.priority}

onChange={(e) =>

                        setEditForm((current) => ({

                          ...current,

                          priority: e.target.value as TaskPriority,

                        }))

                      }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"

                    >

                      {priorities.map((priority) => (

                        <option key={priority} value={priority}>

                          {priority}

                        </option>

                      ))}

                    </select>

                  </div>


                  <div>

                    <label className="mb-2 block text-sm font-semibold text-slate-700">

                      Due Date

                    </label>


                    <input

type="date"

value={editForm.dueDate}

onChange={(e) =>

                        setEditForm((current) => ({

                          ...current,

                          dueDate: e.target.value,

                        }))

                      }

style={fieldStyle}

className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"

                    />

                  </div>


                  <div className="flex gap-3 pt-2">

                    <button

onClick={cancelEditing}

disabled={!!updatingId}

className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"

                    >

                      <X size={16} />

                      Cancel

                    </button>


                    <button

onClick={saveTaskChanges}

disabled={!!updatingId || !editForm.title.trim()}

className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"

                    >


                      {updatingId === selectedTask.id

                        ? "Saving..."

                        : "Save Changes"}

                    </button>

                  </div>

                </>

              ) : (

                <>

                  {/* Task Overview */}

                  <div>

                    <span

className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${

                        statusStyles[selectedTask.status]

                      }`}

                    >

                      {selectedTask.status.replace("_", " ")}

                    </span>


                    <h3 className="mt-4 text-2xl font-bold leading-snug text-slate-800">

                      {selectedTask.title}

                    </h3>


                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-500">

                      {selectedTask.description ||

                        "No description provided."}

                    </p>

                  </div>


                  {/* Task Information */}

                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">

                    <h4 className="mb-4 text-sm font-bold text-slate-800">

                      Task Information

                    </h4>


                    <div className="space-y-5">

                      <div className="flex items-center justify-between gap-4">

                        <span className="text-sm text-slate-500">

                          Project

                        </span>

                        <span className="text-sm font-semibold text-slate-800">

                          {selectedTask.project?.name || "No project"}

                        </span>

                      </div>


                      <div className="flex items-center justify-between gap-4">

                        <span className="text-sm text-slate-500">

                          Priority

                        </span>

                        <span

className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${

                            priorityStyles[selectedTask.priority]

                          }`}

                        >

                          {selectedTask.priority}

                        </span>

                      </div>


                      <div className="flex items-center justify-between gap-4">

                        <span className="text-sm text-slate-500">

                          Due Date

                        </span>

                        <span className="text-sm font-semibold text-slate-800">

                          {formatDate(selectedTask.dueDate)}

                        </span>

                      </div>


                      <div className="flex items-center justify-between gap-4">

                        <span className="text-sm text-slate-500">

                          Task ID

                        </span>

                        <span className="max-w-[200px] truncate text-xs text-slate-500">

                          {selectedTask.id}

                        </span>

                      </div>

                    </div>

                  </div>


                  {canManage && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Update Task Status
                      </label>
                      <select
                        value={selectedTask.status}
                        disabled={updatingId === selectedTask.id}
                        onChange={(e) => updateStatus(selectedTask.id, e.target.value as TaskStatus)}
                        style={fieldStyle}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none focus:border-violet-500 disabled:opacity-50"
                      >
                        {statuses.map((status) => (
                          <option key={status.id} value={status.id}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}


                  {isEmployee ? (
                    <section className="space-y-4 rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
                      <div>
                        <h4 className="font-semibold text-slate-800">Submit work for review</h4>
                        <p className="mt-1 text-sm text-slate-500">
                          Describe what you completed. Your task creator will be notified.
                        </p>
                      </div>

                      {selectedTask.submissions?.[0] && (
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-700">Latest submission</span>
                            <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              selectedTask.submissions[0].status === "APPROVED"
                                ? "bg-emerald-50 text-emerald-700"
                                : selectedTask.submissions[0].status === "CHANGES_REQUESTED"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-violet-50 text-violet-700"
                            }`}>
                              {selectedTask.submissions[0].status.replace("_", " ")}
                            </span>
                          </div>
                          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                            {selectedTask.submissions[0].completionNotes}
                          </p>
                          {selectedTask.submissions[0].feedback && (
                            <div className="mt-3 rounded-lg bg-amber-50 p-3">
                              <p className="text-xs font-semibold text-amber-800">Reviewer feedback</p>
                              <p className="mt-1 whitespace-pre-wrap text-sm text-amber-900">
                                {selectedTask.submissions[0].feedback}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {selectedTask.status !== "COMPLETED" &&
                        selectedTask.status !== "IN_REVIEW" &&
                        selectedTask.submissions?.[0]?.status !== "PENDING" && (
                          <>
                            <label className="block text-sm font-semibold text-slate-700" htmlFor="completion-notes">
                              Completion notes
                            </label>
                            <textarea
                              id="completion-notes"
                              rows={5}
                              value={completionNotes}
                              onChange={(e) => setCompletionNotes(e.target.value)}
                              placeholder="Explain what you completed..."
                              style={fieldStyle}
                              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                            />
                            <button
                              onClick={submitForReview}
                              disabled={submitting || !completionNotes.trim()}
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Send size={16} />
                              {submitting ? "Submitting..." : "Submit for Review"}
                            </button>
                          </>
                        )}

                      {selectedTask.status === "IN_REVIEW" && (
                        <p className="rounded-xl bg-white p-3 text-sm font-medium text-violet-700">
                          Your work is waiting for review.
                        </p>
                      )}
                    </section>
                  ) : (
                    <button
                      onClick={startEditing}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                      <Pencil size={16} />
                      Edit Task
                    </button>
                  )}

                  {canManage && (
                    <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
                      <p className="text-sm font-semibold text-violet-800">Keep moving forward</p>
                      <p className="mt-1 text-xs leading-5 text-violet-600">
                        Update your task status as you make progress.
                      </p>
                    </div>
                  )}

                </>

              )}

            </div>

          </aside>

        </div>

      )}

    </div>

  );

}
