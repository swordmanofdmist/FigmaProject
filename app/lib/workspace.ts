import type { Account } from "./auth";
export type Person = Pick<Account, "id" | "name" | "username" | "role"> & {
  _id?: string;
  pictureVersion?: string;
  skills?: string[];
  desc?: string;
};
export type Profile = Person & {
  email: string;
  phone?: string;
  representative?: string;
  address?: string;
  acceptedJobs?: string[];
  jobsPosted?: string[];
};
export type Job = {
  _id: string;
  companyId: Person;
  title: string;
  description: string;
  skillsRequired: string[];
  status: "Direct" | "Open";
  createdAt: string;
};
export type Application = {
  _id: string;
  createdAt: string;
  jobId: Job | null;
  mentorId: Person | null;
  companyId: Person | null;
  applicationType: "mentorToCompany" | "companyToMentor";
  status: "pending" | "accepted" | "rejected";
  acceptedStatus: "done" | "rejected" | "in progress";
  message: string;
};
export type Workspace = {
  jobs: Job[];
  applications: Application[];
  people: Person[];
  profile: Profile;
};
export class WorkspaceAuthError extends Error {}
export async function workspaceRequest<T>(path: string, method = "GET", body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body ? {
      "Content-Type": body instanceof Blob ? body.type : "application/json"
    } : undefined,
    body: body ? body instanceof Blob ? body : JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(15000)
  });
  if (response.status === 401 && method !== "DELETE") throw new WorkspaceAuthError("Your session expired. Please log in again.");
  const data = await response.json().catch(() => ({
    message: "The service is unavailable. Please try again."
  }));
  if (!response.ok) throw new Error(data.message || "Unable to complete the request.");
  return data as T;
}
export async function loadWorkspace(user: Account, signal?: AbortSignal): Promise<Workspace> {
  const [{
    jobs
  }, {
    applications
  }, {
    users: people
  }, {
    user: profile
  }] = await Promise.all([workspaceRequest<{
    jobs: Job[];
  }>("jobs", "GET", undefined, signal), workspaceRequest<{
    applications: Application[];
  }>("applications", "GET", undefined, signal), workspaceRequest<{
    users: Person[];
  }>(`users?role=${user.role === "startup" ? "mentor" : "startup"}`, "GET", undefined, signal), workspaceRequest<{
    user: Profile;
  }>(`users/${user.id}`, "GET", undefined, signal)]);
  return {
    jobs,
    applications,
    people,
    profile
  };
}
export const personName = (person: Person | null | undefined) => person?.name || person?.username || "Account unavailable";
export const splitSkills = (value: FormDataEntryValue | null) => String(value || "").split(",").map(skill => skill.trim()).filter(Boolean);
