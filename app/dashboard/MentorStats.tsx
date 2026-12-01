import { useState } from "react";
import { personName, type Workspace } from "../lib/workspace";
import { Avatar } from "./components";
import "./mentor-stats.css";

export default function MentorStats({ data, onEdit }: { data: Workspace; onEdit: () => void }) {
  const [today] = useState(() => new Date());
  const [selectedMetric, setSelectedMetric] = useState("finished");
  const { profile, applications, jobs } = data;
  const submitted = applications.filter(item => item.applicationType === "mentorToCompany");
  const assigned = applications.filter(item => item.status === "accepted");
  const finished = assigned.filter(item => item.acceptedStatus === "done");
  const overview = [
    { id: "jobs", label: "Total Jobs", records: jobs, detail: "Jobs available to your account", caption: "Available jobs by posting month · Last 12 months", unit: "jobs" },
    { id: "assigned", label: "Total Assigned Jobs", records: assigned, detail: "Accepted applications and offers", caption: "Assigned jobs by application month · Last 12 months", unit: "assigned jobs" },
    { id: "applied", label: "Jobs That You Have Applied", records: submitted, detail: "Applications you submitted", caption: "Applications submitted each month · Last 12 months", unit: "applications" },
    { id: "finished", label: "Finished Jobs", records: finished, detail: "Accepted jobs marked done", caption: "Finished jobs by application month · Last 12 months", unit: "finished jobs" },
  ];
  const selected = overview.find(item => item.id === selectedMetric)!;
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 11 + index, 1);
    return {
      label: date.toLocaleDateString("en-GB", { month: "short" }),
      fullLabel: date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
      count: selected.records.filter(item => {
        const created = new Date(item.createdAt);
        return created.getFullYear() === date.getFullYear() && created.getMonth() === date.getMonth();
      }).length,
    };
  });
  const maximum = Math.max(2, ...months.map(month => month.count));
  const points = months.map((month, index) => ({ x: 42 + index * 38, y: 190 - month.count / maximum * 145 }));
  // Horizontal tangents keep the smooth curve between adjacent monthly counts.
  const curve = points.reduce((path, point, index) => {
    if (!index) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  return <section className="mentor-stats" aria-labelledby="mentor-stats-title">
    <h1 id="mentor-stats-title">My Stats</h1>
    <div className="mentor-stats-profile-grid">
      <article className="mentor-stats-identity">
        <Avatar person={profile} />
        <h2>{personName(profile)}</h2>
        <p className="mentor-stats-profession">Mentor</p>
        <div className="mentor-stats-contact">
          <a href={`mailto:${profile.email}`}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></svg>{profile.email}</a>
          {profile.phone ? <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 3 3 5-3 3c2 3 3 4 6 6l3-3 5 3c-1 4-3 5-6 4C8 18 6 16 3 9 2 6 3 4 7 3Z" /></svg>{profile.phone}</a> : <span>Phone not added</span>}
        </div>
      </article>
      <article className="mentor-stats-about">
        <header><h2>About</h2><button type="button" onClick={onEdit} aria-label="Edit mentor profile" title="Edit profile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5H5v15h15v-8M14 6l4 4M11 13l-1 4 4-1 7-7-3-3Z" /></svg></button></header>
        <p className="mentor-stats-skills">Skills: {profile.skills?.length ? profile.skills.join(" | ") : "Add your skills to complete your profile."}</p>
        <p className="mentor-stats-bio">{profile.desc || "Tell startups about your experience and how you can help. Use the edit button to add your introduction."}</p>
      </article>
    </div>
    <div className="mentor-stats-bottom-grid">
      <section className="mentor-stats-performance" aria-labelledby="performance-title">
        <h2 id="performance-title">Performance Over Time</h2>
        <div className="mentor-stats-chart-card" id="mentor-stats-chart-panel">
          <h3>{selected.label}</h3>
          <p aria-live="polite">{selected.caption}</p>
          <svg className="mentor-stats-chart" viewBox="0 0 490 230" role="img" aria-labelledby="stats-chart-title stats-chart-description">
            <title id="stats-chart-title">{selected.label} over the last 12 months</title>
            <desc id="stats-chart-description">{months.map(month => `${month.fullLabel}: ${month.count}`).join(". ")}</desc>
            {[45, 117.5, 190].map(y => <line key={y} x1="22" x2="482" y1={y} y2={y} className="mentor-stats-gridline" />)}
            <text x="4" y="36">{maximum}</text><text x="4" y="181">0</text>
            <path d={curve} className="mentor-stats-curve" />
            {months.map((month, index) => <g key={month.fullLabel}><circle cx={points[index].x} cy={points[index].y} r="7" fill="transparent"><title>{month.fullLabel}: {month.count} {selected.unit}</title></circle><text x={points[index].x} y="211" textAnchor="middle">{month.label}</text></g>)}
          </svg>
          {!months.some(month => month.count > 0) && <p className="mentor-stats-empty">No {selected.unit} to show for these months.</p>}
        </div>
      </section>
      <section className="mentor-stats-overview" aria-labelledby="quick-overview-title">
        <h2 id="quick-overview-title">Quick Overview</h2>
        <div className="mentor-stats-options" role="group" aria-label="Choose a statistic to chart">
          {overview.map(item => <button key={item.id} type="button" title={item.detail} aria-pressed={selectedMetric === item.id} aria-controls="mentor-stats-chart-panel" onClick={() => setSelectedMetric(item.id)}>
            <span>{item.label}</span><strong>{item.records.length}</strong>
          </button>)}
        </div>
      </section>
    </div>
  </section>;
}
