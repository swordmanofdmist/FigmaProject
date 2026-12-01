import { useState } from "react";
import { personName, type Person, type Workspace } from "../lib/workspace";
import { Avatar, Empty, Filters, WorkStatus, type Mutate } from "./components";
import "./startup-dashboard.css";

export default function StartupDashboard({ data, search, busy, onMutate, onCreate, onMentor }: {
  data: Workspace;
  search: string;
  busy: boolean;
  onMutate: Mutate;
  onCreate: () => void;
  onMentor: (mentor: Person) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [today] = useState(() => new Date());
  const accepted = data.applications.filter(item => item.status === "accepted");
  const completed = accepted.filter(item => item.acceptedStatus === "done");
  const query = search.trim().toLowerCase();
  const visible = accepted.filter(item => (filter === "all" || item.acceptedStatus === filter) && `${item.jobId?.title || ""} ${personName(item.mentorId)}`.toLowerCase().includes(query));
  const mentors = data.people.map(mentor => ({ mentor, count: completed.filter(item => (item.mentorId?._id || item.mentorId?.id) === (mentor.id || mentor._id)).length }))
    .filter(item => item.count > 0 && `${personName(item.mentor)} ${item.mentor.skills?.join(" ") || ""}`.toLowerCase().includes(query))
    .sort((a, b) => b.count - a.count || personName(a.mentor).localeCompare(personName(b.mentor))).slice(0, 3);
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 11 + index, 1);
    const count = completed.filter(item => {
      const created = new Date(item.createdAt);
      return created.getFullYear() === date.getFullYear() && created.getMonth() === date.getMonth();
    }).length;
    return { label: date.toLocaleDateString("en-GB", { month: "short" }), fullLabel: date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), count };
  });
  const maximum = Math.max(2, ...months.map(month => month.count));
  const points = months.map((month, index) => ({ x: 40 + index * 38, y: 205 - month.count / maximum * 150 }));
  const curve = points.reduce((path, point, index) => {
    if (!index) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  return <div className="startup-overview">
    <h1 className="sr-only">Startup Dashboard</h1>
    <section className="startup-assigned" aria-labelledby="startup-assigned-title">
      <h2 id="startup-assigned-title">Assigned Jobs</h2>
      <Filters title="Filter assigned jobs" items={["all", "done", "rejected", "in progress"]} value={filter} onChange={setFilter} />
      <div className="startup-assigned-list">{visible.map(application => <article key={application._id} data-status={application.acceptedStatus}>
        <span title={`${application.jobId?.title || "Job unavailable"} · ${personName(application.mentorId)}`}>{application.jobId?.title || "Job unavailable"}<span className="sr-only"> — {personName(application.mentorId)}</span></span>
        <WorkStatus application={application} busy={busy} onMutate={onMutate} />
      </article>)}</div>
      {!visible.length && <Empty>{accepted.length ? "No assigned jobs match your filters." : "Accepted applications and offers will appear here."}</Empty>}
      <button type="button" className="startup-create-job" onClick={onCreate}>+ Create New Job</button>
    </section>
    <div className="startup-insights">
      <section aria-labelledby="startup-mentors-title">
        <h2 id="startup-mentors-title">Best Performing Mentors</h2>
        <div className="startup-mentor-ranking">
          {mentors.map(({ mentor, count }) => <button type="button" key={mentor.id || mentor._id} onClick={() => onMentor(mentor)} aria-label={`View ${personName(mentor)}, ${count} completed jobs`}>
            <Avatar person={mentor} />
            <span className="startup-ranking-name">{personName(mentor)}</span>
            <span className="startup-ranking-score"><strong>{count}</strong><small>Achieved Jobs</small></span>
            <svg className="startup-ranking-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 5 12 3-3 12M4 9l10 2-2 10" /></svg>
          </button>)}
          {!mentors.length && <Empty>{query ? "No ranked mentors match your search." : "Complete assignments to see your best performing mentors."}</Empty>}
        </div>
      </section>
      <section className="startup-statistics" aria-labelledby="startup-statistics-title">
        <h2 id="startup-statistics-title">OVERALL STATISTIC</h2>
        <div className="startup-chart-card">
          <h3>STATISTICS</h3>
          <p>Finished assignments by application month</p>
          <svg className="startup-activity-chart" viewBox="0 0 490 250" role="img" aria-labelledby="startup-chart-title startup-chart-description">
            <title id="startup-chart-title">Finished assignments over the last 12 months</title>
            <desc id="startup-chart-description">{months.map(month => `${month.fullLabel}: ${month.count}`).join(". ")}</desc>
            {[55, 130, 205].map(y => <line key={y} x1="18" x2="480" y1={y} y2={y} />)}
            <text x="4" y="46">{maximum}</text><text x="4" y="196">0</text>
            <path d={curve} />
            {months.map((month, index) => <g key={month.fullLabel}><circle cx={points[index].x} cy={points[index].y} r="8" fill="transparent"><title>{month.fullLabel}: {month.count} finished assignments</title></circle><text x={points[index].x} y="226" textAnchor="middle">{month.label}</text></g>)}
          </svg>
          {!months.some(month => month.count) && <p className="startup-chart-empty">No finished assignments to show for these months.</p>}
        </div>
      </section>
    </div>
  </div>;
}
