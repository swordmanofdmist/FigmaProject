"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import BrandMark from "../components/BrandMark";
import Chat from "./Chat";
import MentorStats from "./MentorStats";
import StartupDashboard from "./StartupDashboard";
import { authRequest, type Account } from "../lib/auth";
import { loadWorkspace, personName, workspaceRequest, WorkspaceAuthError, type Application, type Job, type Person, type Workspace } from "../lib/workspace";
import { ApplicationForm, JobForm, ProfileView } from "./forms";
import { Avatar, Empty, Filters, Heading, Metrics, NavIcon, PlusIcon, Skills, Status, WorkStatus, errorMessage, label, type Mutate, type View } from "./components";
type Editor = {
  type: "job";
  job?: Job;
} | {
  type: "application";
  job?: Job;
  mentor?: Person;
  application?: Application;
};
type ViewProps = {
  data: Workspace;
  user: Account;
  search: string;
  busy: boolean;
  onMutate: Mutate;
};
function AssignedJobs({
  applications,
  search,
  busy,
  onMutate
}: {
  applications: Application[];
  search: string;
  busy: boolean;
  onMutate: Mutate;
}) {
  const [filter, setFilter] = useState("all");
  const assigned = applications.filter(app => app.status === "accepted");
  const shown = assigned.filter(app => (filter === "all" || app.acceptedStatus === filter) && `${app.jobId?.title} ${personName(app.companyId)} ${personName(app.mentorId)}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="workspace-panel">
    <h2>Assigned Jobs</h2>
    <Filters title="Filter assigned jobs" items={["all", "done", "rejected", "in progress"]} value={filter} onChange={setFilter} />
    <div className="workspace-rows">{shown.map(app => <article key={app._id}>
        <div>
          <strong>{app.jobId?.title || "Job unavailable"}</strong>
          <small>{personName(app.companyId)} · {personName(app.mentorId)}</small>
        </div>
        <WorkStatus application={app} busy={busy} onMutate={onMutate} />
      </article>)}</div>
    {shown.length === 0 && <Empty>{assigned.length ? "No assigned jobs match your filters." : "Accepted applications and offers will appear here."}</Empty>}
  </section>;
}

function DashboardOverview({
  data,
  user,
  search,
  busy,
  onMutate,
  onCreate,
  onView
}: ViewProps & {
  onCreate: () => void;
  onView: (view: View) => void;
}) {
  const isStartup = user.role === "startup";
  const accepted = data.applications.filter(app => app.status === "accepted");
  const completed = accepted.filter(app => app.acceptedStatus === "done");
  const offers = data.applications.filter(app => app.applicationType === "companyToMentor" && app.status === "pending");
  const mentors = data.people.map(mentor => ({
    mentor,
    done: completed.filter(app => app.mentorId?._id === mentor.id).length
  })).filter(item => item.done > 0).sort((a, b) => b.done - a.done).slice(0, 5);
  const metrics: [string, number][] = isStartup ? [["Jobs posted", data.jobs.length], ["Applications to review", data.applications.filter(app => app.status === "pending" && app.applicationType === "mentorToCompany").length], ["Active mentors", new Set(accepted.map(app => app.mentorId?._id)).size], ["Completed jobs", completed.length]] : [["Open opportunities", data.jobs.filter(job => job.status === "Open").length], ["Incoming offers", offers.length], ["In progress", accepted.filter(app => app.acceptedStatus === "in progress").length], ["Completed jobs", completed.length]];
  return <>
    <Heading eyebrow={`YOUR ${user.role.toUpperCase()} WORKSPACE`} title={`${label(user.role)} Dashboard`} description={isStartup ? "Build your mentor team and keep your company’s work moving." : "Find your next startup, respond to offers, and track your impact."}>
      {isStartup ? <button className="workspace-primary" onClick={onCreate}><PlusIcon />Create New Job</button> : <button className="workspace-primary" onClick={() => onView("jobs")}>Explore Open Jobs →</button>}
    </Heading>
    <Metrics items={metrics} />
    <div className="workspace-overview">
      <AssignedJobs applications={data.applications} search={search} busy={busy} onMutate={onMutate} />
      <aside className="workspace-panel">
        <h2>{isStartup ? "Best Performing Mentors" : "Incoming Job Offers"}</h2>
        <p className="workspace-muted">{isStartup ? "Completed assignments at your startup" : "Startups that would like to work with you"}</p>
        {isStartup ? <>
          {mentors.map(({
            mentor,
            done
          }) => <article className="workspace-person-row" key={mentor.id}>
            <Avatar person={mentor} />
            <div>
              <strong>{personName(mentor)}</strong>
              <small>{done} completed {done === 1 ? "job" : "jobs"}</small>
            </div>
          </article>)}
          {mentors.length === 0 && <Empty>Your mentor rankings will grow as assignments are completed.</Empty>}
        </> : <>
          {offers.slice(0, 4).map(app => <article className="workspace-offer-preview" key={app._id}>
            <strong>{app.jobId?.title}</strong>
            <p>{personName(app.companyId)}</p>
            <Status value="pending" />
          </article>)}
          {offers.length === 0 && <Empty>Direct offers from startups will appear here.</Empty>}
        </>}
        <button className="workspace-link" onClick={() => onView(isStartup ? "mentors" : "applications")}>{isStartup ? "Explore mentors →" : "Manage applications & offers →"}</button>
      </aside>
    </div>
  </>;
}

function JobsView({
  data,
  user,
  search,
  busy,
  onCreate,
  onEdit,
  onRespond,
  onMutate,
  onApplications
}: ViewProps & {
  onCreate: () => void;
  onEdit: (job: Job) => void;
  onRespond: (job: Job) => void;
  onApplications: () => void;
}) {
  const [skill, setSkill] = useState("");
  const [sort, setSort] = useState("newest");
  const isStartup = user.role === "startup";
  const jobs = data.jobs.filter(job => (isStartup || job.status === "Open") && `${job.title} ${job.description} ${personName(job.companyId)} ${job.skillsRequired.join(" ")}`.toLowerCase().includes(search.toLowerCase()) && (!skill || job.skillsRequired.includes(skill))).sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : b.createdAt.localeCompare(a.createdAt));
  const skills = [...new Set(data.jobs.filter(job => isStartup || job.status === "Open").flatMap(job => job.skillsRequired))].sort();
  return <section>
    <Heading eyebrow={isStartup ? "FIND THE RIGHT EXPERTISE" : "MAKE YOUR NEXT CONNECTION"} title={isStartup ? "Your Startup Jobs" : "Startup Open Jobs"} description={isStartup ? "Create open opportunities or send a direct job offer to a mentor." : "Discover opportunities from startups and share how you can help."}>{isStartup && <button className="workspace-primary" onClick={onCreate}><PlusIcon />Create New Job</button>}</Heading>
    <div className="workspace-toolbar">
      <label>Skill<select value={skill} onChange={event => setSkill(event.target.value)}>
          <option value="">All skills</option>
          {skills.map(item => <option key={item}>{item}</option>)}
        </select></label>
      <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="newest">Newest first</option>
          <option value="title">Job title</option>
        </select></label>
      <span>{`${jobs.length} ${jobs.length === 1 ? "job" : "jobs"}`}</span>
    </div>
    <div className="workspace-job-grid">{jobs.map(job => {
        const application = data.applications.find(app => app.jobId?._id === job._id);
        const applicants = data.applications.filter(app => app.jobId?._id === job._id);
        return <article className="workspace-job-card" key={job._id}>
        <div className="workspace-card-top">
          <Avatar person={job.companyId} />
          <div>
            <strong>{personName(job.companyId)}</strong>
            <small>{new Date(job.createdAt).toLocaleDateString("en-GB")}</small>
          </div>
          <Status value={job.status.toLowerCase()} />
        </div>
        <h2>{job.title}</h2>
        <p className="workspace-description">{job.description}</p>
        <Skills items={job.skillsRequired} />
        {isStartup ? <>
          <button className="workspace-link" onClick={onApplications}>{applicants.length} {applicants.length === 1 ? "application / offer" : "applications / offers"} →</button>
          <footer className="workspace-actions">
            <button className="workspace-primary" onClick={() => onRespond(job)}>Offer to Mentor</button>
            <button onClick={() => onEdit(job)}>Edit Job</button>
            <button className="workspace-danger" disabled={busy} onClick={() => {
                if (window.confirm(`Delete “${job.title}” and all related applications?`)) void onMutate(`jobs/${job._id}`, "DELETE", undefined, "Job deleted.");
              }}>Delete Job</button>
          </footer>
        </> : <footer className="workspace-actions">{application ? <>
            <Status value={application.status} />
            <button onClick={onApplications}>View Application</button>
          </> : <button className="workspace-primary" disabled={busy} onClick={() => onRespond(job)}>Apply for Job</button>}</footer>}
      </article>;
      })}</div>
    {jobs.length === 0 && <Empty>{isStartup ? "No jobs yet. Create your first job, or adjust your search." : "No open jobs match your search. Check back for new opportunities."}</Empty>}
  </section>;
}

function MentorDirectory({
  data,
  search,
  onOffer
}: {
  data: Workspace;
  search: string;
  onOffer: (mentor: Person) => void;
}) {
  const mentors = data.people.filter(mentor => `${personName(mentor)} ${mentor.skills?.join(" ")} ${mentor.desc || ""}`.toLowerCase().includes(search.toLowerCase()));
  return <section>
    <Heading eyebrow="EXPERTISE FOR YOUR NEXT CHAPTER" title="Mentors" description="Connect with registered mentors and offer a job that fits their skills."></Heading>
    <div className="workspace-job-grid">{mentors.map(mentor => <article className="workspace-job-card" key={mentor.id}>
        <div className="workspace-card-top">
          <Avatar person={mentor} />
          <div>
            <h2>{personName(mentor)}</h2>
            <small>Startup Mentor</small>
          </div>
        </div>
        <p>{mentor.desc || "This mentor has not added an introduction yet."}</p>
        <Skills items={mentor.skills} />
        <footer className="workspace-actions"><button className="workspace-primary" onClick={() => onOffer(mentor)}>Offer Job</button></footer>
      </article>)}</div>
    {mentors.length === 0 && <Empty>No mentors match your search. New mentors appear here after registering.</Empty>}
  </section>;
}

function ApplicationsView({
  data,
  user,
  search,
  busy,
  onMutate,
  onEditMessage
}: ViewProps & {
  onEditMessage: (app: Application) => void;
}) {
  const [filter, setFilter] = useState("all");
  const shown = data.applications.filter(app => (filter === "all" || app.status === filter) && `${app.jobId?.title} ${personName(app.mentorId)} ${personName(app.companyId)} ${app.message}`.toLowerCase().includes(search.toLowerCase()));
  return <section>
    <Heading eyebrow="KEEP THE CONVERSATION MOVING" title={user.role === "startup" ? "Applications & Offers" : "My Applications & Offers"} description={user.role === "startup" ? "Review mentor applications and follow the offers you have sent." : "Respond to startup offers and track the applications you have sent."}></Heading>
    <Filters title="Filter applications" items={["all", "pending", "accepted", "rejected"]} value={filter} onChange={setFilter} />
    <div className="workspace-application-list">{shown.map(app => {
        const recipient = app.applicationType === "mentorToCompany" ? user.role === "startup" : user.role === "mentor";
        const other = user.role === "startup" ? app.mentorId : app.companyId;
        return <article className="workspace-panel" key={app._id}>
        <div className="workspace-card-top">
          {other && <Avatar person={other} />}
          <div>
            <h2>{app.jobId?.title || "Job unavailable"}</h2>
            <small>{personName(other)} · {app.applicationType === "companyToMentor" ? "Job offer" : "Mentor application"} · {recipient ? "Received" : "Sent"}</small>
          </div>
          <Status value={app.status} />
        </div>
        <p className="workspace-description">{app.jobId?.description}</p>
        <Skills items={app.jobId?.skillsRequired} />
        {app.message && <blockquote className="workspace-message">{app.message}</blockquote>}
        <footer className="workspace-actions">
          {app.status === "pending" && recipient && <>
            <button className="workspace-primary" disabled={busy} onClick={() => void onMutate(`applications/${app._id}`, "PATCH", {
                status: "accepted"
              }, "Accepted. The job is now in Assigned Jobs.")}>Accept</button>
            <button disabled={busy} onClick={() => void onMutate(`applications/${app._id}`, "PATCH", {
                status: "rejected"
              }, "Response saved.")}>Reject</button>
          </>}
          {app.status === "pending" && !recipient && <button disabled={busy} onClick={() => onEditMessage(app)}>Edit Message</button>}
          {app.status !== "accepted" && <button className="workspace-danger" disabled={busy} onClick={() => {
              if (window.confirm(recipient ? "Remove this application or offer?" : "Withdraw this application or offer?")) void onMutate(`applications/${app._id}`, "DELETE", undefined, "Application removed.");
            }}>{recipient ? "Remove" : "Withdraw"}</button>}
          {app.status === "accepted" && <WorkStatus application={app} busy={busy} onMutate={onMutate} showLabel />}
        </footer>
      </article>;
      })}</div>
    {shown.length === 0 && <Empty>No applications or offers match these filters.</Empty>}
  </section>;
}
export default function DashboardApp({
  user
}: {
  user: Account;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedView = searchParams.get("view");
  const allowedViews: View[] = ["dashboard", "jobs", "applications", "profile", user.role === "startup" ? "mentors" : "stats"];
  const view: View = allowedViews.includes(requestedView as View) ? requestedView as View : "dashboard";
  const search = searchParams.get("q") || "";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  useEffect(() => {
    function restoreView() {
      setEditor(null);
      setNotice("");
      setError("");
      setMobileOpen(false);
    }
    window.addEventListener("popstate", restoreView);
    return () => window.removeEventListener("popstate", restoreView);
  }, []);
  function openEditor(value: Editor) {
    setError("");
    setEditor(value);
  }
  const mutationLock = useRef(false);
  async function refresh() {
    setData(await loadWorkspace(user));
    setError("");
  }
  useEffect(() => {
    const controller = new AbortController();
    void loadWorkspace(user, controller.signal).then(workspace => {
      if (!controller.signal.aborted) {
        setData(workspace);
        setError("");
      }
    }).catch(error => {
      if (!controller.signal.aborted) {
        if (error instanceof WorkspaceAuthError) router.replace("/login");
        else setError(errorMessage(error));
      }
    });
    return () => controller.abort();
  }, [user, router]);
  const mutate: Mutate = async (path, method, body, message) => {
    if (mutationLock.current) return false;
    mutationLock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await workspaceRequest(path, method, body);
      setNotice(message || "Changes saved.");
      // A successful save must not be resubmitted if only the following reload fails.
      try {
        await refresh();
      } catch {
        setError("Your change was saved, but the dashboard could not refresh. Use Retry to load the latest data.");
      }
      return true;
    } catch (error) {
      if (error instanceof WorkspaceAuthError) router.replace("/login");
      setError(errorMessage(error));
      return false;
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  };
  function setSearch(value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    // Typing updates this screen without adding one history entry per keystroke.
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  function showView(next: View, nextSearch = "") {
    const url = new URL(window.location.href);
    if (next === "dashboard") url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    if (nextSearch) url.searchParams.set("q", nextSearch);
    else url.searchParams.delete("q");
    const destination = `${url.pathname}${url.search}${url.hash}`;
    if (destination !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.pushState(null, "", destination);
    }
    setEditor(null);
    setNotice("");
    setError("");
    setMobileOpen(false);
  }
  async function logout() {
    try {
      await authRequest("logout");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setError(errorMessage(error));
    }
  }
  const isStartup = user.role === "startup";
  const navigation: [View, string][] = [["dashboard", "Dashboard"], ...(!isStartup ? [["stats", "My Stats"] as [View, string]] : []), ["jobs", isStartup ? "Your Jobs" : "Open Jobs"], ...(isStartup ? [["mentors", "Mentors"] as [View, string]] : []), ["applications", isStartup ? "Applications" : "My Applications"], ["profile", "My Profile"]];
  const placeholders: Record<View, string> = {
    stats: "Search…",
    dashboard: "Search assigned jobs…",
    jobs: "Search jobs, startups, skills…",
    mentors: "Search mentors, skills…",
    applications: "Search applications & offers…",
    profile: "Search…"
  };
  return <main className={`dashboard-shell workspace-${user.role} ${isStartup && view === "dashboard" ? "startup-dashboard-view" : ""} ${view === "stats" ? "workspace-stats-view" : ""} ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
    <button className="mobile-sidebar-toggle" type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-expanded={mobileOpen} aria-label="Toggle navigation menu"><svg viewBox="0 0 24 24" aria-hidden="true">{mobileOpen ? <path d="m6 6 12 12M6 18 18 6" /> : <path d="M5 6h14M5 12h14M5 18h14" />}</svg></button>
    <aside className="dashboard-sidebar">
      <div className="dashboard-brand">
        <BrandMark />
        <span>Mentor Token</span>
      </div>
      <span className="workspace-sidebar-role">{label(user.role)} workspace</span>
      <button className="sidebar-toggle" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
      <nav className="dashboard-nav" aria-label={`${label(user.role)} dashboard navigation`}>{navigation.map(([key, name]) => <button key={key} className={view === key ? "active" : ""} onClick={() => showView(key)} aria-current={view === key ? "page" : undefined} title={name}>
          <NavIcon type={key} />
          <span>{name}</span>
        </button>)}</nav>
      <button className="dashboard-logout" onClick={logout} aria-label="Logout">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M14 5H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h7M13 16h14m-6-6 6 6-6 6" /></svg>
        <b>Logout</b>
      </button>
    </aside>
    <Chat />
    <section className="dashboard-main">
      <header className="dashboard-topbar">
        <label className="dashboard-search">
          <span className="sr-only">{placeholders[view]}</span>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="14" cy="14" r="9" />
            <path d="m21 21 7 7" />
          </svg>
          <input disabled={view === "profile" || view === "stats"} value={search} onChange={event => setSearch(event.target.value)} placeholder={isStartup && view === "dashboard" ? "Search mentor or job…" : placeholders[view]} />
        </label>
        <div className="dashboard-company">
          <Avatar person={data?.profile || user} />
          {isStartup ? <span>{personName(data?.profile || user)}</span> : <div className="dashboard-profile-details">
            <span className="dashboard-profile-name">{personName(data?.profile || user)}</span>
            <span className="dashboard-profile-role">Mentor</span>
          </div>}
        </div>
      </header>
      {notice && <p className="workspace-notice" role="status">{notice}</p>}
      {error && <div className="workspace-error" role="alert">
        {error}{" "}
        <button className="workspace-link" onClick={() => void refresh().catch(error => setError(errorMessage(error)))}>Retry</button>
      </div>}
      {!data && !error && <p className="workspace-loading" role="status">Loading your {user.role} workspace…</p>}
      {data && <>
        {view === "stats" && !isStartup && <MentorStats data={data} onEdit={() => showView("profile")} />}
        {view === "dashboard" && isStartup && <StartupDashboard data={data} search={search} busy={busy} onMutate={mutate} onCreate={() => openEditor({ type: "job" })} onMentor={mentor => {
          showView("mentors", personName(mentor));
        }} />}
        {view === "dashboard" && !isStartup && <DashboardOverview data={data} user={user} search={search} busy={busy} onMutate={mutate} onCreate={() => openEditor({
          type: "job"
        })} onView={showView} />}
        {view === "jobs" && <JobsView data={data} user={user} search={search} busy={busy} onCreate={() => openEditor({
          type: "job"
        })} onEdit={job => openEditor({
          type: "job",
          job
        })} onRespond={job => openEditor({
          type: "application",
          job
        })} onMutate={mutate} onApplications={() => showView("applications")} />}
        {view === "mentors" && isStartup && <MentorDirectory data={data} search={search} onOffer={mentor => openEditor({
          type: "application",
          mentor
        })} />}
        {view === "applications" && <ApplicationsView data={data} user={user} search={search} busy={busy} onMutate={mutate} onEditMessage={application => openEditor({
          type: "application",
          application
        })} />}
        {view === "profile" && <ProfileView key={data.profile.id} profile={data.profile} busy={busy} onMutate={mutate} />}
        {editor?.type === "job" && isStartup && <JobForm job={editor.job} busy={busy} error={error} onSave={body => mutate(editor.job ? `jobs/${editor.job._id}` : "jobs", editor.job ? "PATCH" : "POST", body, "Job saved.")} onClose={() => setEditor(null)} />}
        {editor?.type === "application" && <ApplicationForm data={data} user={user} initialJob={editor.job} initialMentor={editor.mentor} application={editor.application} busy={busy} error={error} onSave={body => mutate(editor.application ? `applications/${editor.application._id}` : "applications", editor.application ? "PATCH" : "POST", body, editor.application ? "Message saved." : isStartup ? "Job offer sent." : "Application sent.")} onClose={() => setEditor(null)} />}
      </>}
    </section>
  </main>;
}
