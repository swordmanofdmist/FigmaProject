import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Resolve configuration relative to this file, regardless of the launch directory.
dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)), quiet: true });
