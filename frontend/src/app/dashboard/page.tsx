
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
    FolderKanban,
    Zap,
  } from "lucide-react";
  
  const stats = [
    {
      title: "Total Projects",
      value: "24",
      detail: "+12% this month",
      icon: BriefcaseBusiness,
      color: "bg-violet-100 text-violet-700",
      trend: true,
    },
    {
      title: "Tasks Completed",
      value: "186",
      detail: "+8.4% this month",
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-700",
      trend: true,
    },
    {
      title: "Team Members",
      value: "18",
      detail: "Across 4 departments",
      icon: Users,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Pending Tasks",
      value: "32",
      detail: "8 due this week",
      icon: Clock3,
      color: "bg-orange-100 text-orange-700",
    },
  ];
  
  const projects = [
    {
      name: "Website Redesign",
      category: "Design & Development",
      progress: 85,
      color: "bg-violet-500",
      members: ["A", "R", "M"],
      due: "Nov 20",
    },
    {
      name: "Mobile Application",
      category: "Product Development",
      progress: 62,
      color: "bg-blue-500",
      members: ["J", "S", "K"],
      due: "Nov 25",
    },
    {
      name: "Marketing Campaign",
      category: "Marketing",
      progress: 42,
      color: "bg-pink-500",
      members: ["P", "D"],
      due: "Nov 28",
    },
  ];
  
  const tasks = [
    {
      name: "Finalize homepage design",
      project: "Website Redesign",
      priority: "High",
      color: "text-rose-600 bg-rose-50",
      due: "Today",
    },
    {
      name: "Review API integration",
      project: "Mobile Application",
      priority: "Medium",
      color: "text-amber-700 bg-amber-50",
      due: "Tomorrow",
    },
    {
      name: "Prepare campaign content",
      project: "Marketing Campaign",
      priority: "Low",
      color: "text-emerald-700 bg-emerald-50",
      due: "Nov 18",
    },
  ];
  
  const activities = [
    {
      initials: "AM",
      color: "bg-violet-100 text-violet-700",
      text: "Alex Morgan completed a task",
      time: "10 minutes ago",
    },
    {
      initials: "SJ",
      color: "bg-blue-100 text-blue-700",
      text: "Sarah joined Website Redesign",
      time: "35 minutes ago",
    },
    {
      initials: "RK",
      color: "bg-pink-100 text-pink-700",
      text: "Rahul shared a document",
      time: "1 hour ago",
    },
  ];
  
  export default function DashboardPage() {
    return (
      <div className="space-y-7">
  
        {/* Welcome section */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-medium text-violet-600">
              Saturday, November 14, 2026
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#21183c] sm:text-3xl">
              Good evening, Abhi!
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Here's what's happening in your workspace today.
            </p>
          </div>
  
          <button className="flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-[#5936a8] to-[#8652d9] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5">
            <Plus size={17} />
            Create new
          </button>
        </section>
  
        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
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
                  <button aria-label={`More options for ${stat.title}`}>
                    <MoreHorizontal className="text-gray-400" size={20} />
                  </button>
                </div>
  
                <p className="mt-5 text-sm text-gray-500">{stat.title}</p>
  
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-3xl font-bold text-[#241b3e]">
                    {stat.value}
                  </h3>
                  {stat.trend && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                      <TrendingUp size={12} />
                      Growing
                    </span>
                  )}
                </div>
  
                <p className="mt-2 text-xs text-gray-400">{stat.detail}</p>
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
              <button className="flex items-center gap-1 text-xs font-semibold text-violet-600">
                View all <ArrowRight size={14} />
              </button>
            </div>
  
            <div className="mt-6 space-y-6">
              {projects.map((project) => (
                <div key={project.name}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800">
                        {project.name}
                      </h4>
                      <p className="mt-1 text-xs text-gray-400">
                        {project.category}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#33245f]">
                      {project.progress}%
                    </span>
                  </div>
  
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${project.color}`}
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
  
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {project.members.map((member, index) => (
                        <div
                          key={index}
                          className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-[10px] font-bold text-violet-700"
                        >
                          {member}
                        </div>
                      ))}
                    </div>
                    <span className="text-[11px] text-gray-400">
                      Due {project.due}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
  
          {/* AI Insights */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#49318f] via-[#6844b6] to-[#9162d7] p-6 text-white shadow-lg shadow-violet-200">
            <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[30px] border-white/10" />
            <div className="absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-2xl" />
  
            <div className="relative">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-white/15 p-2">
                  <Sparkles size={21} />
                </div>
                <span className="text-sm font-semibold">OpsMind Intelligence</span>
              </div>
  
              <div className="mt-7">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-medium tracking-wide">
                  AI INSIGHT PREVIEW
                </span>
                <h3 className="mt-4 text-2xl font-bold leading-tight">
                  Your team is making great progress!
                </h3>
                <p className="mt-3 text-sm leading-6 text-violet-100">
                  Your project progress and task completion patterns can help
                  identify bottlenecks and improve team performance.
                </p>
              </div>
  
              <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Zap size={16} />
                  Suggested action
                </div>
                <p className="mt-2 text-xs leading-5 text-violet-100">
                  Review high-priority tasks approaching their deadlines.
                </p>
              </div>
  
              <button className="mt-6 flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-violet-800 transition hover:bg-violet-50">
                Explore AI insights <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </section>
  
        {/* Tasks + activity */}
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
              <button className="text-xs font-semibold text-violet-600">
                View all
              </button>
            </div>
  
            <div className="mt-5 space-y-1">
              {tasks.map((task) => (
                <div
                  key={task.name}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-4 transition hover:bg-violet-50/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Circle size={18} className="shrink-0 text-gray-300" />
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-gray-800">
                        {task.name}
                      </h4>
                      <p className="mt-1 text-xs text-gray-400">
                        {task.project}
                      </p>
                    </div>
                  </div>
  
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${task.color}`}>
                      {task.priority}
                    </span>
                    <span className="whitespace-nowrap text-[11px] text-gray-400">
                      {task.due}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
  
          {/* Activity */}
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
  
            <div className="mt-6 space-y-6">
              {activities.map((activity, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${activity.color}`}>
                    {activity.initials}
                  </div>
                  <div>
                    <p className="text-xs font-medium leading-5 text-gray-700">
                      {activity.text}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {activity.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
  
            <button className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-50 py-3 text-xs font-semibold text-violet-700 transition hover:bg-violet-100">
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
                8 tasks are due this week.
              </p>
            </div>
            <ArrowRight size={17} className="ml-auto text-gray-400" />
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
            <ArrowRight size={17} className="ml-auto text-gray-400" />
          </div>
        </section>
  
        <p className="pb-2 text-center text-[10px] text-gray-400">
          OpsMind Workspace · Dashboard preview
        </p>
      </div>
    );
  }
  