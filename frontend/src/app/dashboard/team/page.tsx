
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  Mail,
  ShieldCheck,
  BriefcaseBusiness,
  X,
  Loader2,
  AlertCircle,
  Clock3,
  CheckCircle2,
  Send,
} from "lucide-react";

type Role = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
};

type Invitation = {
    id: string;
    email: string;
    role: Role;
    expiresAt: string;
    acceptedAt: string | null;
    revokedAt: string | null; // Add this
    createdAt: string;
  };

type Profile = {
  id: string;
  name: string;
  email: string;
  role: Role;
  organization?: {
    name: string;
  };
};

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : `Request failed (${response.status})`,
    );
  }

  return data as T;
}

const roleStyles: Record<Role, string> = {
  OWNER: "bg-purple-100 text-purple-700",
  ADMIN: "bg-blue-100 text-blue-700",
  MANAGER: "bg-amber-100 text-amber-700",
  EMPLOYEE: "bg-slate-100 text-slate-600",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function invitationStatus(invitation: Invitation) {
    if (invitation.acceptedAt) return "Accepted";
    if (invitation.revokedAt) return "Revoked";
    if (new Date(invitation.expiresAt) < new Date()) return "Expired";
    return "Pending";
  }

export default function TeamPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [showInviteModal, setShowInviteModal] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("EMPLOYEE");

  const currentRole = profile?.role;

  const canInvite =
    currentRole === "OWNER" ||
    currentRole === "ADMIN" ||
    currentRole === "MANAGER";

  const allowedRoles: Role[] =
    currentRole === "OWNER"
      ? ["ADMIN", "MANAGER", "EMPLOYEE"]
      : currentRole === "ADMIN"
        ? ["MANAGER", "EMPLOYEE"]
        : currentRole === "MANAGER"
          ? ["EMPLOYEE"]
          : [];

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const profileResponse = await fetch("/api/auth/me", {
        cache: "no-store",
      });

      const profileData = await readResponse<Profile>(profileResponse);

      setProfile(profileData);

      const requests = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        ...(profileData.role !== "EMPLOYEE"
          ? [fetch("/api/invitations", { cache: "no-store" })]
          : []),
      ]);

      const usersData = await readResponse<TeamMember[]>(requests[0]);

      if (!Array.isArray(usersData)) {
        throw new Error("Unexpected team members response.");
      }

      setMembers(usersData);

      if (profileData.role !== "EMPLOYEE") {
        const invitationsData = await readResponse<Invitation[]>(
          requests[1],
        );

        if (!Array.isArray(invitationsData)) {
          throw new Error("Unexpected invitations response.");
        }

        setInvitations(invitationsData);
      } else {
        setInvitations([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load team.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const query = search.toLowerCase();

      const matchesSearch =
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "ALL" || member.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [members, search, roleFilter]);

  const pendingCount = invitations.filter(
    (item) => invitationStatus(item) === "Pending",
  ).length;

  const acceptedCount = invitations.filter(
    (item) => invitationStatus(item) === "Accepted",
  ).length;

  const expiredCount = invitations.filter(
    (item) => invitationStatus(item) === "Expired",
  ).length;

  async function sendInvitation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });

      await readResponse<Invitation>(response);

      setSuccess(`Invitation sent to ${inviteEmail.trim()}.`);
      setInviteEmail("");
      setInviteRole("EMPLOYEE");
      setShowInviteModal(false);

      await loadTeam();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send invitation.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function revokeInvitation(invitation: Invitation) {
    const confirmed = window.confirm(
      `Are you sure you want to revoke the invitation for ${invitation.email}?`,
    );
  
    if (!confirmed) return;
  
    setRevokingId(invitation.id);
    setError("");
    setSuccess("");
  
    try {
      const response = await fetch(
        `/api/invitations/${invitation.id}`,
        {
          method: "DELETE",
        },
      );
  
      await readResponse<{ message: string }>(response);
  
      setSuccess(`Invitation for ${invitation.email} revoked successfully.`);
  
      await loadTeam();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to revoke invitation.",
      );
    } finally {
      setRevokingId(null);
    }
  }
  
  const stats = [
    {
      label: "Total Members",
      value: members.length,
      icon: Users,
      color: "bg-violet-100 text-violet-600",
    },
    {
      label: "Administrators",
      value: members.filter(
        (member) => member.role === "ADMIN" || member.role === "OWNER",
      ).length,
      icon: ShieldCheck,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Managers",
      value: members.filter((member) => member.role === "MANAGER").length,
      icon: BriefcaseBusiness,
      color: "bg-amber-100 text-amber-600",
    },
    {
      label: "Pending Invites",
      value: pendingCount,
      icon: Mail,
      color: "bg-pink-100 text-pink-600",
    },
  ];

  return (
    <div className="min-h-full space-y-7 pb-10 text-slate-800">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
            <span>Workspace</span>
            <span>/</span>
            <span className="font-medium text-violet-600">Team</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Team
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your people, roles and team invitations.
          </p>

          {profile?.organization?.name && (
            <p className="mt-1 text-xs text-violet-600">
              {profile.organization.name}
            </p>
          )}
        </div>

        {canInvite && (
          <button
            onClick={() => {
              setError("");
              setShowInviteModal(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            <UserPlus size={18} />
            Invite Member
          </button>
        )}
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span className="flex-1 break-words">{error}</span>
          <button
            onClick={loadTeam}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          {success}
          <button
            onClick={() => setSuccess("")}
            className="ml-auto text-emerald-600"
          >
            <X size={17} />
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

      {/* Members */}
      <section>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Team Members
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              People in your organization
            </p>
          </div>

          <span className="text-sm text-slate-400">
            {filteredMembers.length} members
          </span>
        </div>

        {/* Search and filter */}
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 outline-none focus:border-violet-400"
          >
            <option value="ALL">All Roles</option>
            <option value="OWNER">Owner</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-100 bg-white">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <Loader2 size={22} className="animate-spin text-violet-600" />
              Loading team members...
            </div>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-violet-200 bg-white px-5 text-center">
            <div className="mb-4 rounded-2xl bg-violet-50 p-5 text-violet-600">
              <Users size={30} />
            </div>
            <h3 className="font-bold text-slate-800">
              No team members found
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Try changing your search or role filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-sm font-bold text-violet-700">
                    {getInitials(member.name)}
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${roleStyles[member.role]}`}
                  >
                    {member.role}
                  </span>
                </div>

                <h3 className="mt-4 font-bold text-slate-900">
                  {member.name}
                </h3>

                <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-500">
                  <Mail size={14} className="shrink-0 text-slate-400" />
                  {member.email}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <span>Joined</span>
                  <span>{formatDate(member.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Invitations */}
      {canInvite && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Invitations
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Track invitations sent to new members.
              </p>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                label: "Pending",
                value: pendingCount,
                icon: Clock3,
                color: "text-amber-600",
              },
              {
                label: "Accepted",
                value: acceptedCount,
                icon: CheckCircle2,
                color: "text-emerald-600",
              },
              {
                label: "Expired",
                value: expiredCount,
                icon: AlertCircle,
                color: "text-red-500",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4"
                >
                  <Icon size={20} className={item.color} />
                  <div>
                    <p className="text-xs text-slate-400">{item.label}</p>
                    <p className="text-xl font-bold text-slate-800">
                      {loading ? "—" : item.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Loading invitations...
              </div>
            ) : invitations.length === 0 ? (
              <div className="p-10 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Send size={22} />
                </div>
                <h3 className="font-semibold text-slate-800">
                  No invitations yet
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Invitations you send will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Email</th>
                      <th className="px-5 py-4 font-semibold">Role</th>
                      <th className="px-5 py-4 font-semibold">Sent</th>
                      <th className="px-5 py-4 font-semibold">Expires</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {invitations.map((invitation) => {
                      const status = invitationStatus(invitation);

                      return (
                        <tr key={invitation.id}>
                          <td className="px-5 py-4 text-sm font-medium text-slate-800">
                            {invitation.email}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${roleStyles[invitation.role]}`}
                            >
                              {invitation.role}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(invitation.createdAt)}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(invitation.expiresAt)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                status === "Accepted"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : status === "Expired"
                                  ? "bg-red-50 text-red-600"
                                  : status === "Revoked"
                                    ? "bg-slate-100 text-slate-600"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {status === "Accepted" ? (
                                <CheckCircle2 size={13} />
                              ) : (
                                <Clock3 size={13} />
                              )}
                              {status}
                            </span>
                          </td>
                          <td className="px-5 py-4">
  {status === "Pending" && (
    <button
      type="button"
      onClick={() => revokeInvitation(invitation)}
      disabled={revokingId === invitation.id}
      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {revokingId === invitation.id ? "Revoking..." : "Revoke"}
    </button>
  )}
</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Invite modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                  <UserPlus size={21} />
                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  Invite a team member
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Send an invitation to join your organization.
                </p>
              </div>

              <button
                onClick={() => setShowInviteModal(false)}
                aria-label="Close modal"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={sendInvitation} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <input
                  required
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Assign Role
                </label>

                <select
                  required
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as Role)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                >
                  {allowedRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-violet-50 p-4 text-xs leading-5 text-violet-700">
                The invited person will receive an email with a link to join
                your organization. The invitation expires according to your
                organization's invitation settings.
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
                  onClick={() => setShowInviteModal(false)}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Send Invite
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
