import "./backend/config.js";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import next from "next";
import api from "./backend/app.js";
import { connectDatabase, disconnectDatabase } from "./backend/database.js";

export async function startCombinedServer({
  port = Number(process.env.WEB_PORT || 3000),
  hostname = process.env.WEB_HOST || "127.0.0.1",
  dev = true,
  connect = true,
} = {}) {
  // Server components can reach the API through the same listener.
  process.env.BACKEND_URL = `http://127.0.0.1:${port}`;

  const web = next({ dev, hostname, port });
  const handle = web.getRequestHandler();
  if (connect) await connectDatabase();

  try {
    await web.prepare();
    const server = createServer((req, res) => {
      const pathname = new URL(req.url || "/", `http://${hostname}:${port}`).pathname;
      if (pathname === "/api" || pathname.startsWith("/api/")) {
        api(req, res);
      } else {
        handle(req, res);
      }
    });

    await new Promise((resolveListen, rejectListen) => {
      server.once("error", rejectListen);
      server.listen(port, hostname, resolveListen);
    });
    console.log(`App and API ready at http://${hostname}:${port}`);

    return async () => {
      await new Promise((done) => server.close(done));
      await web.close?.();
      if (connect) await disconnectDatabase();
    };
  } catch (error) {
    await web.close?.();
    if (connect) await disconnectDatabase();
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const close = await startCombinedServer({ dev: !process.argv.includes("--production") });
    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.once(signal, async () => {
        await close();
        process.exit();
      });
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
