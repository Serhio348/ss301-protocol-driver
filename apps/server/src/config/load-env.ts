import { config as loadDotenv } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const thisFilePath = fileURLToPath(import.meta.url);
const thisDir = dirname(thisFilePath);
const envPath = resolve(thisDir, "../../.env");

loadDotenv({ path: envPath, override: true });
