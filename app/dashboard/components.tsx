import { ReactNode, useEffect, useRef } from "react";
import Image from "next/image";
import { personName, type Application, type Person } from "../lib/workspace";
export type View = "dashboard" | "stats" | "jobs" | "mentors" | "applications" | "profile";
export type Mutate = (path: string, method: string, body?: object, message?: string) => Promise<boolean>;
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Cannot reach the service. Please try again.";
export const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
export function PlusIcon() {
  return <svg className="workspace-button-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
}

export function NavIcon({
  type
}: {
  type: View;
}) {
  return <svg viewBox="0 0 32 32" aria-hidden="true">{type === "stats" ? <><rect x="5" y="4" width="22" height="24" rx="2" /><path d="M11 22V11h4v11M20 10v7h3v-7" /></> : type === "dashboard" ? <>
      <rect x="4" y="4" width="9" height="9" rx="2" />
      <rect x="19" y="4" width="9" height="9" rx="2" />
      <rect x="4" y="19" width="9" height="9" rx="2" />
      <rect x="19" y="19" width="9" height="9" rx="2" />
    </> : type === "profile" || type === "mentors" ? <>
      <circle cx="16" cy="10" r="5" />
      <path d="M7 27c0-5 4-9 9-9s9 4 9 9" />
    </> : <>
      <rect x="5" y="7" width="22" height="21" rx="3" />
      <path d="M11 7V4h10v3M11 15h10M11 21h7" />
    </>}</svg>;
}

export function Avatar({
  person
}: {
  person: Person;
}) {
  if (person.pictureVersion) {
    return <span className="workspace-avatar workspace-portrait-avatar" aria-hidden="true">
      <Image src={`/api/users/${person.id || person._id}/picture?v=${person.pictureVersion}`} alt="" width={100} height={100} unoptimized />
    </span>;
  }
  if (person.role === "startup") {
    return <span className="workspace-avatar workspace-startup-avatar" aria-hidden="true">
      <Image src="/assets/startup-avatar.png" alt="" width={100} height={100} sizes="100px" />
    </span>;
  }
  if (person.username === "demo-mentor") {
    return <span className="workspace-avatar workspace-portrait-avatar" aria-hidden="true">
      <Image src="/assets/maya-matt.png" alt="" width={100} height={100} sizes="100px" />
    </span>;
  }
  return <span className="workspace-avatar" aria-hidden="true">{personName(person).split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span>;
}

export function Status({
  value
}: {
  value: string;
}) {
  return <b className={`job-status status-${value.replaceAll(" ", "-")}`}>{label(value)}</b>;
}

export function Empty({
  children
}: {
  children: ReactNode;
}) {
  return <div className="workspace-empty">
    <span aria-hidden="true">◇</span>
    <p>{children}</p>
  </div>;
}

export function Metrics({
  items
}: {
  items: [string, number][];
}) {
  return <div className="workspace-metrics">{items.map(([name, count]) => <article key={name}>
      <span>{name}</span>
      <strong>{count}</strong>
    </article>)}</div>;
}

export function Field({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return <label className="workspace-field">
    <span>{title}</span>
    {children}
  </label>;
}

export function Skills({
  items = []
}: {
  items?: string[];
}) {
  return <div className="workspace-tags">{items.map((skill, index) => <span key={`${skill}-${index}`}>{skill}</span>)}</div>;
}

export function Filters({
  items,
  value,
  title,
  onChange
}: {
  items: string[];
  value: string;
  title: string;
  onChange: (value: string) => void;
}) {
  return <div className="job-filters" role="group" aria-label={title}>
    {items.map(item => <button key={item} type="button" className={value === item ? "active" : ""} aria-pressed={value === item} onClick={() => onChange(item)}>{label(item)}</button>)}
  </div>;
}

export function WorkStatus({
  application,
  busy,
  onMutate,
  showLabel = false
}: {
  application: Application;
  busy: boolean;
  onMutate: Mutate;
  showLabel?: boolean;
}) {
  const title = showLabel ? "Work status" : `Work status for ${application.jobId?.title}`;
  return <label className="workspace-progress">
    <span className={showLabel ? undefined : "sr-only"}>{title}</span>
    <select aria-label={title} disabled={busy} value={application.acceptedStatus} onChange={event => void onMutate(`applications/${application._id}`, "PATCH", {
      acceptedStatus: event.target.value
    }, "Work status updated.")}>
      {["in progress", "done", "rejected"].map(status => <option key={status} value={status}>{label(status)}</option>)}
    </select>
  </label>;
}

export function Heading({
  eyebrow,
  title,
  description,
  children
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return <header className="workspace-heading">
    <div>
      <p className="workspace-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    {children}
  </header>;
}

export function Modal({
  title,
  onClose,
  children
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="workspace-modal" onCancel={event => {
    event.preventDefault();
    onClose();
  }} onClick={event => {
    if (event.target === event.currentTarget) {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
    }
  }} aria-labelledby="workspace-modal-title">
    <button className="workspace-modal-close" onClick={onClose} aria-label="Close dialog">×</button>
    <h2 id="workspace-modal-title">{title}</h2>
    {children}
  </dialog>;
}
