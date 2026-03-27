import "./config/load-env.js";
import { readMeterInstantSnapshot } from "./meter/client.js";

async function main(): Promise<void> {
  try {
    const snapshot = await readMeterInstantSnapshot();
    console.log(JSON.stringify({ ok: true, snapshot }, null, 2));
  } catch (error) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        },
        null,
        2,
      ),
    );
    process.exitCode = 1;
  }
}

void main();
