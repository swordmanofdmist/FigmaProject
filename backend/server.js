import "./config.js";
import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./database.js";

try {
  await connectDatabase();
  const server = app.listen(process.env.PORT || 3001, "127.0.0.1", () => console.log(`API ready at http://127.0.0.1:${process.env.PORT || 3001}`));
  server.on("error", async (error) => {
    console.error(error.code === "EADDRINUSE" ? "API port is already in use. Stop the other API or change PORT and BACKEND_URL together." : `API could not start (${error.code || error.name}).`);
    await disconnectDatabase();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(`Cannot start API: ${error.message}`);
  process.exit(1);
}
