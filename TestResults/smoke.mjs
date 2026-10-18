import { chromium } from "playwright";

if (process.argv.includes("--registration")) {
  await import("./registration-ui.mjs");
  process.exit(0);
}

const browser = await chromium.launch({ channel: "msedge", headless: true });

for (const viewport of [
  { name: "landing-desktop", path: "/", width: 1440, height: 1000 },
  { name: "landing-mobile", path: "/", width: 390, height: 844 },
  { name: "about-desktop", path: "/about", width: 1440, height: 1000 },
  { name: "about-mobile", path: "/about", width: 390, height: 844 },
  { name: "contact-desktop", path: "/contact", width: 1600, height: 1000 },
  { name: "contact-mobile", path: "/contact", width: 390, height: 844 },
  { name: "register-desktop", path: "/register", width: 1440, height: 1024 },
  { name: "register-mobile", path: "/register", width: 390, height: 844 },
  { name: "login-desktop", path: "/login", width: 1440, height: 1024 },
  { name: "login-mobile", path: "/login", width: 390, height: 844 },
  { name: "dashboard-desktop", path: "/dashboard", width: 1440, height: 1024 },
  { name: "dashboard-mobile", path: "/dashboard", width: 390, height: 844 },
]) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(`http://127.0.0.1:3000${viewport.path}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `TestResults/${viewport.name}.png`, fullPage: true });

  let formStatus = null;
  if (viewport.path === "/contact") {
    await page.getByPlaceholder("Full Name").fill("Test User");
    await page.getByPlaceholder("Email adress").fill("test@example.com");
    await page.getByPlaceholder("Your message").fill("This is a browser smoke test.");
    await page.getByRole("button", { name: "SEND MESSAGE" }).click();
    formStatus = await page.getByRole("status").textContent();
  }
  if (viewport.path === "/register") {
    await page.getByRole("textbox", { name: "Password", exact: true }).fill("Launch123!");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.screenshot({ path: `TestResults/${viewport.name}-step-2.png`, fullPage: true });
    await page.getByLabel(/Legal Representative/).fill("Test Founder");
    await page.getByLabel(/Registered Business Adress/).fill("123 Startup Street");
    await page.getByRole("button", { name: "Register" }).click();
    formStatus = await page.getByRole("heading", { name: "YOUR STARTUP IS READY!" }).textContent();
  }
  if (viewport.path === "/login") {
    await page.getByRole("textbox", { name: "Password", exact: true }).fill("Launch123!");
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.getByRole("button", { name: "Log in" }).click();
    formStatus = await page.getByRole("heading", { name: "WELCOME BACK!" }).textContent();
  }
  if (viewport.path === "/dashboard") {
    if (viewport.width <= 900) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.getByRole("button", { name: "Mentors", exact: true }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `TestResults/${viewport.name}-mentors.png`, fullPage: true });
    await page.getByRole("button", { name: "Add New Mentor" }).click();
    await page.screenshot({ path: `TestResults/${viewport.name}-new-mentor.png`, fullPage: true });
    await page.getByRole("button", { name: "Create new Mentor" }).click();
    const mentorsAfterCreate = await page.locator(".mentor-profile-card").count();
    await page.getByRole("button", { name: "View Mentor", exact: true }).first().click();
    await page.screenshot({ path: `TestResults/${viewport.name}-view-mentor.png`, fullPage: true });
    const offersBeforeCancel = await page.locator(".mentor-pending-offers article").count();
    await page.getByRole("button", { name: "Cancel Offer" }).first().click();
    const offersAfterCancel = await page.locator(".mentor-pending-offers article").count();
    await page.getByRole("button", { name: "Offer New Job" }).click();
    await page.screenshot({ path: `TestResults/${viewport.name}-offer-job.png`, fullPage: true });
    await page.getByPlaceholder("Write short description about job offering").fill("Help our startup expand account revenue through a focused upsell and cross-sell plan.");
    await page.getByRole("button", { name: "Send Job Offer" }).click();
    const offersAfterSend = await page.locator(".mentor-pending-offers article").count();
    if (viewport.width <= 900) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.getByRole("button", { name: "Dashboard", exact: true }).click();
    await page.getByRole("button", { name: "Rejected" }).click();
    const rejectedJobs = await page.locator(".job-row").count();
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByPlaceholder("Search Mentor...").fill("Crystal");
    const matchingMentors = await page.locator(".ranked-mentor").count();
    if (viewport.width <= 900) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.getByRole("button", { name: "Jobs", exact: true }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `TestResults/${viewport.name}-jobs.png`, fullPage: true });
    const startupJobs = await page.locator(".startup-job-card").count();
    await page.getByPlaceholder("Search Startup Jobs...").fill("Funding");
    const matchingStartupJobs = await page.locator(".startup-job-card").count();
    await page.getByRole("button", { name: "Create New Job" }).click();
    await page.getByRole("button", { name: "View More" }).first().click();
    await page.screenshot({ path: `TestResults/${viewport.name}-open-jobs.png`, fullPage: true });
    const openJobs = await page.locator(".open-job-card").count();
    await page.locator(".open-jobs-toolbar select").nth(1).selectOption("Sales");
    const salesOpenJobs = await page.locator(".open-job-card").count();
    await page.getByRole("button", { name: "Filters" }).click();
    await page.getByRole("button", { name: "Toggle jobs grid view" }).click();
    if (viewport.width <= 900) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    else await page.getByRole("button", { name: "Toggle sidebar" }).click();
    const menuChanged = await page.locator(".dashboard-shell").evaluate((element) => element.classList.contains("sidebar-collapsed") || element.classList.contains("mobile-open"));
    formStatus = `mentorsAfterCreate=${mentorsAfterCreate};offers=${offersBeforeCancel}->${offersAfterCancel}->${offersAfterSend};rejectedJobs=${rejectedJobs};matchingMentors=${matchingMentors};startupJobs=${startupJobs};matchingStartupJobs=${matchingStartupJobs};openJobs=${openJobs};salesOpenJobs=${salesOpenJobs};menuChanged=${menuChanged}`;
  }

  console.log(JSON.stringify({
    viewport: viewport.name,
    title: await page.title(),
    pageWidth: await page.evaluate(() => document.documentElement.scrollWidth),
    viewportWidth: await page.evaluate(() => window.innerWidth),
    pageHeight: await page.evaluate(() => document.documentElement.scrollHeight),
    errors,
    formStatus,
    overflow: await page.evaluate(() => [...document.querySelectorAll("*")]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return { tag: element.tagName, className: element.className, left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
      })
      .filter((item) => item.left < -1 || item.right > window.innerWidth + 1)
      .slice(0, 15)),
  }));

  await page.close();
}

await browser.close();
