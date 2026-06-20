import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
process.env["NODE_ENV"] = "test";
process.env["JOBS_ENABLED"] = "false";
