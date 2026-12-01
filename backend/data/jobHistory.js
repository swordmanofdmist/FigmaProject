import { demoId } from "./seedDemo.js";

// Fixed dates and IDs make this dataset repeatable without shifting chart history.
const monthlyVolume = [4, 6, 8, 7, 10, 11, 8, 6, 9, 10, 8];
const companies = [
  ["northstar", "collaboration platform"],
  ["greenloop", "reusable packaging marketplace"],
  ["atlas", "appointment-booking platform"],
];
const specialties = [
  ["maya", ["Product strategy", "UX research"], [
    ["Customer discovery sprint", "Interview pilot customers, summarize their needs and prioritize three product experiments."],
    ["Product roadmap workshop", "Review customer feedback and build a measurable 90-day product roadmap with the founders."],
    ["Activation journey review", "Map the first-use journey, identify friction and propose a practical onboarding experiment."],
  ]],
  ["alex", ["Financial modeling", "Pricing", "Fundraising"], [
    ["Unit economics review", "Review acquisition costs, margins and retention assumptions; deliver a founder-friendly financial model."],
    ["Pricing experiment design", "Compare customer segments and design a pricing test with clear success measures."],
    ["Investor readiness coaching", "Review the pitch narrative and runway scenarios, then lead a mock investor meeting."],
  ]],
  ["sara", ["UX design", "Figma", "Branding"], [
    ["Accessible prototype review", "Test core screens for usability and accessibility and annotate improvements in Figma."],
    ["Design system foundations", "Audit recurring interface patterns and create reusable components and usage guidance."],
    ["Brand messaging workshop", "Clarify positioning and tone of voice and produce a concise messaging guide for the team."],
  ]],
  ["leo", ["Growth", "Analytics", "SEO"], [
    ["Acquisition channel experiment", "Compare acquisition channels, choose a small experiment and set up a weekly results review."],
    ["Retention analytics audit", "Review event tracking and customer cohorts and recommend measurable retention improvements."],
    ["Content and SEO planning", "Map customer search intent and prepare a prioritized content calendar and measurement plan."],
  ]],
  ["priya", ["Node.js", "Cloud architecture", "Security"], [
    ["API reliability review", "Review API boundaries, error handling and monitoring and prioritize reliability improvements."],
    ["Release pipeline coaching", "Coach the engineering team on automated checks, deployments and a practical rollback procedure."],
    ["Security architecture review", "Review authentication, permissions and deployment settings and deliver a prioritized engineering checklist."],
  ]],
  ["omar", ["Operations", "Leadership", "Sales"], [
    ["Founder-led sales workshop", "Practice discovery calls and follow-up and build a simple pipeline review routine."],
    ["Partner onboarding playbook", "Map partner handoffs, assign ownership and document a repeatable onboarding checklist."],
    ["Team delivery coaching", "Help the team establish weekly priorities, delivery reviews and clear decision ownership."],
  ]],
];

export function buildJobHistory() {
  const jobs = [], applications = [];
  for (const [companyIndex, [company, product]] of companies.entries()) {
    for (const [month, count] of monthlyVolume.entries()) {
      for (let index = 0; index < count; index++) {
        const specialtyIndex = (index + month + companyIndex * 2) % specialties.length;
        const [mentor, skillsRequired, topics] = specialties[specialtyIndex];
        const [title, brief] = topics[(month + Math.floor(index / specialties.length)) % topics.length];
        const key = `history-2026:${company}:${month + 1}:${index}`;
        const createdAt = new Date(Date.UTC(2026, month, 1 + Math.floor(index * 24 / count), 9));
        const recent = month >= 9;
        const variant = (index + month * 3 + companyIndex) % 10;
        const isOpen = variant % 2 === 0;
        const job = {
          _id: demoId("job", key), companyId: demoId("user", company),
          title: `${title} - ${createdAt.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}${index >= 6 ? " follow-up" : ""}`,
          description: `${brief} Work with our ${product} team through two working sessions and a written handover. Include clear priorities, owners and a follow-up checklist. Fictional project for the 2026 demo activity history.`,
          skillsRequired, status: isOpen ? "Open" : "Direct", createdAt, updatedAt: createdAt,
        };
        jobs.push(job);
        const status = recent && variant >= 7 ? "pending" : variant === 6 ? "rejected" : "accepted";
        const acceptedStatus = status !== "accepted" ? "in progress" : variant === 5 ? "rejected" : recent && variant >= 3 ? "in progress" : "done";
        const addApplication = (mentorKey, applicationType, response, progress, dayOffset) => {
          const submitted = new Date(createdAt.getTime() + dayOffset * 86400000);
          applications.push({
            _id: demoId("application", `${key}:${mentorKey}`), jobId: job._id, companyId: job.companyId,
            mentorId: demoId("user", mentorKey), applicationType, status: response, acceptedStatus: progress,
            message: applicationType === "companyToMentor"
              ? `We would value your guidance on our ${title.toLowerCase()}. Please help the team agree on practical next steps and a clear handover.`
              : `I can support your ${title.toLowerCase()} with working sessions, actionable feedback and a concise handover for the team.`,
            createdAt: submitted,
            updatedAt: new Date(submitted.getTime() + (response === "pending" ? 0 : progress === "done" ? 3 : 1) * 86400000),
          });
        };
        addApplication(mentor, isOpen ? "mentorToCompany" : "companyToMentor", status, acceptedStatus, 1);
        if (isOpen) {
          // A second applicant makes application lists and conversion counts useful.
          const alternate = specialties[(specialtyIndex + 1 + month % 4) % specialties.length][0];
          addApplication(alternate, "mentorToCompany", recent && variant >= 4 ? "pending" : "rejected", "in progress", 2);
        }
      }
    }
  }
  return { jobs, applications };
}
