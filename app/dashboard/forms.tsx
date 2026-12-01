import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { Account } from "../lib/auth";
import ProfilePicture from "./ProfilePicture";
import { personName, splitSkills, workspaceRequest, type Application, type Job, type Person, type Profile, type Workspace } from "../lib/workspace";
import { Field, Heading, Modal, errorMessage, label, type Mutate } from "./components";
export function ProfileView({
  profile,
  busy,
  onMutate
}: {
  profile: Profile;
  busy: boolean;
  onMutate: Mutate;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fields = new FormData(event.currentTarget);
    const body = {
      ...Object.fromEntries(fields),
      ...(profile.role === "mentor" ? {
        skills: splitSkills(fields.get("skills"))
      } : {})
    };
    await onMutate(`users/${profile.id}`, "PATCH", body, "Profile saved.");
  }
  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const password = String(new FormData(event.currentTarget).get("password"));
    if (!window.confirm("Permanently delete your account and its related jobs and applications?")) return;
    try {
      await workspaceRequest(`users/${profile.id}`, "DELETE", {
        password
      });
      router.replace("/register");
      router.refresh();
    } catch (error) {
      setError(errorMessage(error));
    }
  }
  return <section>
    <Heading eyebrow="MAKE YOURSELF KNOWN" title="My Profile" description={`${profile.email} · ${label(profile.role)} account`} />
    <ProfilePicture profile={profile} busy={busy} onMutate={onMutate} />
    <form className="workspace-panel workspace-form" onSubmit={save}>
      <Field title={profile.role === "startup" ? "Startup Name" : "Full Name"}><input name="name" defaultValue={profile.name} maxLength={120} required /></Field>
      <Field title="Phone"><input name="phone" type="tel" defaultValue={profile.phone} maxLength={60} /></Field>
      {profile.role === "mentor" ? <>
        <Field title="Skills (comma separated)"><input name="skills" defaultValue={profile.skills?.join(", ")} placeholder="JavaScript, Node.js, Sales" /></Field>
        <Field title="About You"><textarea name="desc" defaultValue={profile.desc} maxLength={4000} /></Field>
      </> : <>
        <Field title="Legal Representative"><input name="representative" defaultValue={profile.representative} maxLength={120} /></Field>
        <Field title="Business Address"><input name="address" defaultValue={profile.address} maxLength={300} /></Field>
      </>}
      <button className="workspace-primary" disabled={busy}>{busy ? "Saving…" : "Save Profile"}</button>
    </form>
    {error && <p className="workspace-error" role="alert">{error}</p>}
    <details className="workspace-panel workspace-delete-account">
      <summary>Delete account</summary>
      <p>This permanently removes your account and its related records.</p>
      <form className="workspace-form" onSubmit={remove}>
        <Field title="Confirm Password"><input type="password" name="password" autoComplete="current-password" required /></Field>
        <button className="workspace-danger" disabled={busy}>Delete My Account</button>
      </form>
    </details>
  </section>;
}

export function JobForm({
  job,
  busy,
  error,
  onSave,
  onClose
}: {
  job?: Job;
  busy: boolean;
  error: string;
  onSave: (body: object) => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(job?.title || "");
  const [description, setDescription] = useState(job?.description || "");
  const [drafting, setDrafting] = useState(false);
  const [draftError, setDraftError] = useState("");
  async function draftDescription() {
    setDrafting(true);
    setDraftError("");
    try {
      const result = await workspaceRequest<{ description: string }>(
        "job-description-draft", "POST", { title }, AbortSignal.timeout(30000)
      );
      setDescription(result.description);
    } catch (error) {
      setDraftError(errorMessage(error));
    } finally {
      setDrafting(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (await onSave({
      title: String(data.get("title")).trim(),
      description: String(data.get("description")).trim(),
      skillsRequired: splitSkills(data.get("skills")),
      status: String(data.get("status"))
    })) onClose();
  }
  return <Modal title={job ? "Edit Job" : "Create New Job"} onClose={onClose}><form className="workspace-form" onSubmit={submit}>
      <Field title="Job Title"><input name="title" value={title} onChange={event => setTitle(event.target.value)} readOnly={drafting} maxLength={160} required /></Field>
      <Field title="Description"><textarea name="description" value={description} onChange={event => setDescription(event.target.value)} readOnly={drafting} maxLength={5000} required /></Field>
      {!description && <button type="button" className="workspace-secondary" disabled={busy || drafting || !title.trim()} onClick={draftDescription}>{drafting ? "Drafting…" : "Draft description with Cohere"}</button>}
      {draftError && <p role="alert" className="workspace-error">{draftError}</p>}
      <Field title="Required Skills (comma separated)"><input name="skills" defaultValue={job?.skillsRequired.join(", ")} placeholder="Node.js, React, MongoDB" /></Field>
      <Field title="Job Visibility"><select aria-label="Job Visibility" name="status" defaultValue={job?.status || "Open"}>
          <option value="Open">Open — mentors can apply</option>
          <option value="Direct">Direct — invited mentors only</option>
        </select></Field>
      {error && <p role="alert" className="workspace-error">{error}</p>}
      <button className="workspace-primary" disabled={busy}>{busy ? "Saving…" : "Save Job"}</button>
    </form></Modal>;
}

export function ApplicationForm({
  data,
  user,
  initialJob,
  initialMentor,
  application,
  busy,
  error,
  onSave,
  onClose
}: {
  data: Workspace;
  user: Account;
  initialJob?: Job;
  initialMentor?: Person;
  application?: Application;
  busy: boolean;
  error: string;
  onSave: (body: object) => Promise<boolean>;
  onClose: () => void;
}) {
  const [jobId, setJobId] = useState(initialJob?._id || data.jobs[0]?._id || "");
  const [mentorId, setMentorId] = useState(initialMentor?.id || data.people[0]?.id || "");
  const selectedJob = data.jobs.find(job => job._id === jobId);
  const duplicate = user.role === "startup" && data.applications.some(app => app.jobId?._id === jobId && app.mentorId?._id === mentorId);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = String(new FormData(event.currentTarget).get("message") || "");
    if (await onSave(application ? {
      message
    } : {
      jobId,
      ...(user.role === "startup" ? {
        mentorId
      } : {}),
      message
    })) onClose();
  }
  const isStartup = user.role === "startup";
  return <Modal title={application ? "Edit Message" : isStartup ? "Offer Job" : "Apply for Job"} onClose={onClose}><form className="workspace-form" onSubmit={submit}>
      {!application && <>
        {isStartup ? <>
          <Field title="Job"><select aria-label="Job" required value={jobId} onChange={event => setJobId(event.target.value)}>
              <option value="" disabled>Select a job</option>
              {data.jobs.map(job => <option value={job._id} key={job._id}>{job.title} ({job.status})</option>)}
            </select></Field>
          <Field title="Mentor"><select aria-label="Mentor" required value={mentorId} onChange={event => setMentorId(event.target.value)}>
              <option value="" disabled>Select a mentor</option>
              {data.people.map(mentor => <option value={mentor.id} key={mentor.id}>{personName(mentor)}</option>)}
            </select></Field>
        </> : <p>Apply to <strong>{initialJob?.title}</strong> at {personName(initialJob?.companyId)}.</p>}
        {selectedJob && <p className="workspace-muted">{selectedJob.description}</p>}
      </>}
      <Field title="Message (optional)"><textarea name="message" defaultValue={application?.message} maxLength={2000} placeholder={isStartup ? "Let the mentor know how they can help your startup." : "Tell the startup about your experience and approach."} /></Field>
      {!application && isStartup && data.jobs.length === 0 && <p className="workspace-error">Create a job from Your Startup Jobs before sending an offer.</p>}
      {!application && isStartup && data.people.length === 0 && <p className="workspace-error">A mentor needs to register before you can send an offer.</p>}
      {!application && duplicate && <p className="workspace-error">An application or offer already exists for this mentor and job.</p>}
      {error && <p role="alert" className="workspace-error">{error}</p>}
      <button className="workspace-primary" disabled={busy || !application && (!jobId || isStartup && (!mentorId || duplicate))}>{busy ? "Saving…" : application ? "Save Message" : isStartup ? "Send Job Offer" : "Send Application"}</button>
    </form></Modal>;
}
