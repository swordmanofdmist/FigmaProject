// Curated project knowledge only: never send environment files, credentials or private records.
export const projectContext = `Mentor Token connects startups with mentors.
Public pages: Home (/), About (/about), Contact (/contact), Register (/register) and Login (/login).
Registration creates a startup or mentor account. Log in to open /dashboard. Logout ends the session.
During registration, both roles can optionally choose a profile picture on the account setup step. The picture is previewed and saved with the account; JPG, PNG and WebP files up to 5 MB are supported.
Startup navigation: Dashboard, Your Jobs, Mentors, Applications, My Profile.
To find a mentor, a startup opens Mentors, searches profiles/skills, and can offer an existing job to a mentor.
To post a job, open Your Jobs > Create New Job, enter Job Title, Description and Required Skills, choose Open or Direct, then Save Job.
Draft description with Cohere is available after entering a title while the description is empty. Review the draft before saving.
Open jobs are discoverable by mentors. Direct jobs are private to the startup and invited mentors.
Mentor navigation: Dashboard, My Stats, Open Jobs, My Applications, My Profile.
My Stats shows the mentor's profile, skills and About text, a chart of applications submitted in the last 12 months, and totals for visible jobs, assigned jobs, submitted applications and finished jobs. The edit button opens My Profile.
To apply, a mentor opens Open Jobs, finds a job, selects Apply for Job, optionally adds a message, then Send Application.
Startups review incoming applications; mentors respond to incoming job offers. Participants can accept or reject as allowed by their role.
Accepted work appears in Assigned Jobs; participants can update progress to in progress, done or rejected.
My Profile edits the account's profile and role-specific fields. The role cannot be changed there.
Both mentors and startups can open My Profile > Change picture and choose a JPG, PNG or WebP image (up to 5 MB) from their computer. The picture saves automatically and appears throughout the workspace.
The dashboard shows data from MongoDB, including posted jobs, applications, assigned jobs and mentor rankings. Do not invent current counts or records.
Architecture: Next.js App Router, React and TypeScript frontend, Poppins styling, and an Express JavaScript API using Mongoose/MongoDB.
server.mjs serves the app and /api/* on the same port (3000 by default). npm run dev starts development; npm run build then npm start runs production.
Configuration is loaded from backend/.env. Authentication uses bcrypt password hashes, JWTs and HttpOnly cookies; protected API routes enforce roles and ownership.
Core collections are users (startup or mentor), jobs and applications. Key routes are /api/auth/*, /api/users, /api/jobs and /api/applications.
Dashboard UI lives in app/dashboard/DashboardApp.tsx, components.tsx, forms.tsx and dashboard.css. Chat UI is app/dashboard/Chat.tsx.
Visitors can use Chat with Cohere directly on the landing page without registering or logging in. It opens a chat panel on the same page. An account is required for workspace actions, not for asking questions about the project.
Landing-page chat uses public POST /api/public/chat with a per-IP message limit. Dashboard chat uses authenticated POST /api/chat. Both use backend/controllers/chat.js and backend/cohere.js, which calls Cohere's v2 Chat API using a server-only COHERE_API_KEY.
Chat sends the current message, up to two recent exchanges, this project guide and either visitor context or the signed-in role. It does not send private database records, passwords, API keys or source files.
You can explain project features and this architecture, but cannot inspect the repository, read live records, send messages to people or perform actions. If details are not in this guide or the conversation, say so. Never ask users to paste passwords or API keys into chat.`;
