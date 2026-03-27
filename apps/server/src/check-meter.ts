import "./config/load-env.js";
import { checkMeterPortAndDevice } from "./meter/port-check.js";

async function main(): Promise<void> {
  const result = await checkMeterPortAndDevice();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

void main();
