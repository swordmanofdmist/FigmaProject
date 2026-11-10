// Fictional accounts and scenarios for the real MongoDB-backed workspace.
export const demoPassword = "DemoLaunch123!";

export const demoUsers = [
  { key: "northstar", role: "startup", email: "startup@example.com", username: "demo-startup", name: "Northstar Labs", representative: "Elena Petrova", address: "12 Innovation Street, Skopje", phone: "+389 70 000 101", mentorEmail: "mentor@example.com" },
  { key: "greenloop", role: "startup", email: "greenloop@example.com", username: "demo-greenloop", name: "GreenLoop", representative: "Daniel Reed", address: "24 Demo Avenue, London", phone: "+44 7700 900102", mentorEmail: "alex@example.com" },
  { key: "atlas", role: "startup", email: "atlas@example.com", username: "demo-atlas", name: "Atlas Health", representative: "Nina Markova", address: "8 Example Road, Berlin", phone: "+49 30 0000103", mentorEmail: "sara@example.com" },
  { key: "maya", role: "mentor", email: "mentor@example.com", username: "demo-mentor", name: "Maya Chen", phone: "+44 7700 900201", skills: ["Product strategy", "React", "UX research", "Growth"], desc: "Product and engineering mentor helping early-stage teams turn customer research into focused roadmaps. I run practical discovery workshops and coach teams through their first launches." },
  { key: "alex", role: "mentor", email: "alex@example.com", username: "demo-alex", name: "Alex Morgan", phone: "+44 7700 900202", skills: ["Fundraising", "Financial modeling", "Pricing", "Sales"], desc: "Former startup founder supporting seed fundraising, pricing experiments and repeatable sales. I help teams build clear financial models and investor stories." },
  { key: "sara", role: "mentor", email: "sara@example.com", username: "demo-sara", name: "Sara Novak", phone: "+44 7700 900203", skills: ["Branding", "UX design", "Figma", "UX research"], desc: "Design leader specializing in accessible products and memorable brands. I help founders validate prototypes, improve onboarding and build reusable design systems." },
  { key: "leo", role: "mentor", email: "leo@example.com", username: "demo-leo", name: "Leo Williams", phone: "+44 7700 900204", skills: ["Growth", "SEO", "Analytics", "Content strategy"], desc: "Growth mentor who turns acquisition ideas into measurable experiments. My focus is sustainable content, useful analytics and better activation." },
  { key: "priya", role: "mentor", email: "priya@example.com", username: "demo-priya", name: "Priya Shah", phone: "+44 7700 900205", skills: ["Node.js", "React", "Cloud architecture", "Security"], desc: "Engineering mentor helping small teams ship reliable software. I review architecture, coach developers and make deployment and security practices manageable." },
  { key: "omar", role: "mentor", email: "omar@example.com", username: "demo-omar", name: "Omar Hassan", phone: "+44 7700 900206", skills: ["Operations", "Leadership", "Sales", "Sustainability"], desc: "Operations advisor for growing startups. I work with founders on team routines, partner relationships and practical plans for expanding into new markets." },
];

// key, startup, title, visibility, skills, age in days, description
export const demoJobs = [
  ["discovery", "northstar", "Product discovery workshop", "Open", ["Product strategy", "UX research"], 8, "Help us interview five pilot customers, map their needs and prioritize a focused roadmap for our collaboration platform. Deliver a research summary and a 90-day product plan."],
  ["react", "northstar", "React engineering mentorship", "Open", ["React", "Node.js"], 24, "Coach our two-person engineering team through reusable components, API integration and a dependable release process. Join a weekly pairing session and review pull requests."],
  ["pitch", "northstar", "Seed pitch and investor narrative", "Direct", ["Fundraising", "Product strategy"], 5, "Review our confidential seed deck, sharpen the product story and rehearse answers to investor questions before our next round of meetings."],
  ["growth", "northstar", "Launch growth experiment review", "Open", ["Growth", "Analytics"], 38, "Review the results of our launch experiments and recommend the next acquisition channels. Help the team agree on activation metrics and a weekly review routine."],
  ["onboarding", "northstar", "Customer onboarding redesign", "Direct", ["UX research", "Product strategy"], 20, "Guide a focused onboarding redesign for our pilot customers. The original pilot is on hold, so this assignment demonstrates stopped work in the progress tracker."],
  ["brand", "northstar", "Brand positioning sprint", "Open", ["Branding", "Content strategy"], 12, "Help define our positioning, tone of voice and homepage message. Run a short workshop and leave the team with a usable messaging guide."],
  ["analytics", "northstar", "Analytics dashboard planning", "Open", ["Analytics", "React"], 2, "Help us choose useful product metrics and sketch a reporting dashboard. This fresh opportunity is available for a new mentor application."],
  ["sales", "northstar", "Founder-led sales coaching", "Direct", ["Sales", "Leadership"], 16, "Coach the founders on discovery calls, follow-up and a simple pipeline. We are looking for a mentor who can commit to four practical sessions."],
  ["pricing", "northstar", "SaaS pricing model review", "Open", ["Pricing", "Financial modeling"], 42, "Review our subscription tiers, unit economics and pricing assumptions. Deliver a concise pricing recommendation grounded in customer value."],
  ["sprint", "northstar", "Leadership and delivery routines", "Direct", ["Leadership", "Operations"], 18, "Help the founding team establish weekly priorities, clear ownership and lightweight delivery reviews as our team expands."],
  ["green-market", "greenloop", "Circular economy market entry", "Open", ["Sustainability", "Sales"], 7, "Help our reusable packaging startup identify its first business customers and design a practical market-entry experiment."],
  ["green-platform", "greenloop", "Marketplace architecture review", "Open", ["Node.js", "Cloud architecture"], 15, "Review our marketplace API and deployment plan. Recommend simple improvements for reliability, monitoring and the next stage of growth."],
  ["green-growth", "greenloop", "Sustainable growth playbook", "Direct", ["Growth", "Product strategy"], 14, "Build a referral and retention playbook for our pilot partners. We would like a product mentor to guide the first set of experiments."],
  ["green-brand", "greenloop", "Packaging brand design review", "Open", ["Branding", "Figma"], 30, "Review our partner-facing brand and packaging prototype. Help us communicate the value of reuse clearly and consistently."],
  ["atlas-research", "atlas", "Patient experience research", "Open", ["UX research", "UX design"], 10, "Help plan interviews and usability sessions for a fictional appointment-booking product. Translate findings into an accessible prototype."],
  ["atlas-security", "atlas", "Application security foundations", "Direct", ["Security", "Cloud architecture"], 22, "Review authentication, permissions and deployment practices for our demo booking platform. Provide a prioritized engineering checklist."],
  ["atlas-roadmap", "atlas", "Pilot product roadmap", "Open", ["Product strategy", "Analytics"], 35, "Turn feedback from our fictional pilot into a clear quarterly roadmap with measurable outcomes and a realistic delivery plan."],
  ["atlas-finance", "atlas", "Runway and financial planning", "Open", ["Financial modeling", "Fundraising"], 3, "Help the founders build an 18-month financial model and understand hiring scenarios before planning their next funding round."],
];

// job, mentor, direction, response, work progress, age in days, message
// Every response exists in both directions; accepted work covers all progress filters.
export const demoApplications = [
  ["discovery", "maya", "mentorToCompany", "pending", "in progress", 3, "I can facilitate the customer interviews and help your team turn the findings into a focused roadmap. Shall we start with a discovery call?"],
  ["discovery", "sara", "mentorToCompany", "pending", "in progress", 2, "I would love to help plan the research and build a Figma prototype to test the highest-priority ideas."],
  ["react", "maya", "mentorToCompany", "accepted", "in progress", 20, "Happy to pair with the engineering team each week and review the component architecture as you prepare the next release."],
  ["react", "priya", "mentorToCompany", "pending", "in progress", 4, "I can support the Node.js API integration, release pipeline and engineering reviews alongside your product team."],
  ["pitch", "maya", "companyToMentor", "pending", "in progress", 2, "Maya, we would value your product perspective on our seed pitch. Could you review the deck and join a rehearsal next week?"],
  ["pitch", "alex", "companyToMentor", "pending", "in progress", 1, "Alex, your fundraising experience would be a great fit for our upcoming seed round. We would love your feedback on the financial story."],
  ["growth", "maya", "mentorToCompany", "accepted", "done", 30, "I reviewed the activation funnel with the founders and documented the next three product-led growth experiments."],
  ["growth", "leo", "mentorToCompany", "accepted", "done", 28, "The acquisition review is complete, including a simple weekly dashboard and a prioritized experiment backlog."],
  ["onboarding", "maya", "companyToMentor", "accepted", "rejected", 17, "We would like you to guide the onboarding pilot. Update: the pilot has been stopped after the team changed its launch priorities."],
  ["brand", "maya", "mentorToCompany", "rejected", "in progress", 8, "I can help connect the product positioning with the launch narrative and customer research."],
  ["brand", "sara", "mentorToCompany", "pending", "in progress", 5, "I can run a positioning workshop and create a practical messaging guide for your homepage and pitch materials."],
  ["sales", "maya", "companyToMentor", "rejected", "in progress", 12, "We would like help coaching the founders through their first sales calls. The invitation was declined due to availability."],
  ["sales", "omar", "companyToMentor", "pending", "in progress", 3, "Omar, could you help us establish a practical sales routine and coach the founders through discovery calls?"],
  ["pricing", "alex", "mentorToCompany", "accepted", "done", 36, "The pricing review is complete. The team now has revised tiers, a unit-economics model and a plan to test willingness to pay."],
  ["pricing", "leo", "mentorToCompany", "rejected", "in progress", 34, "I can contribute conversion data and help structure a pricing experiment."],
  ["sprint", "alex", "companyToMentor", "accepted", "done", 14, "Thanks for helping the founders establish a weekly planning routine and a clear ownership map. The initial coaching sessions are complete."],
  ["sprint", "omar", "companyToMentor", "accepted", "in progress", 10, "Please join the next three team planning sessions and help us improve follow-through as the team grows."],
  ["green-market", "omar", "mentorToCompany", "pending", "in progress", 3, "I can help map the first partner segment and coach the team on early customer conversations."],
  ["green-platform", "priya", "mentorToCompany", "accepted", "in progress", 11, "I will review the API boundaries and deployment configuration, then pair with the team on the highest-priority improvements."],
  ["green-platform", "maya", "mentorToCompany", "rejected", "in progress", 9, "I can help align the platform roadmap with partner needs and review the frontend integration."],
  ["green-growth", "maya", "companyToMentor", "pending", "in progress", 6, "Maya, could you help our team shape a referral experiment and improve partner activation?"],
  ["green-growth", "leo", "companyToMentor", "accepted", "in progress", 8, "We would like you to lead a small referral experiment and set up a repeatable growth review."],
  ["green-brand", "sara", "mentorToCompany", "accepted", "done", 25, "The packaging and partner-facing brand review is complete, with a Figma library and updated messaging."],
  ["atlas-research", "sara", "mentorToCompany", "pending", "in progress", 4, "I can help design the research plan and facilitate accessible prototype testing with fictional patient scenarios."],
  ["atlas-security", "priya", "companyToMentor", "accepted", "done", 18, "Please review the demo platform's authentication and deployment setup and leave the team with a prioritized improvement plan."],
  ["atlas-security", "omar", "companyToMentor", "rejected", "in progress", 16, "We invited you to support the review, but agreed an engineering specialist would be a closer fit for this assignment."],
  ["atlas-roadmap", "maya", "companyToMentor", "accepted", "done", 29, "The pilot roadmap is complete. Thank you for helping us turn research findings into measurable quarterly priorities."],
  ["atlas-roadmap", "leo", "mentorToCompany", "accepted", "rejected", 27, "The original analytics scope was stopped when the pilot changed. The work remains here as part of the assignment history."],
];
