import { SerialPort } from "serialport";

export type MeterCheckConfig = {
  comPort: string;
  baudRate: number;
  dataBits: 8;
  parity: "none" | "even" | "odd";
  stopBits: 1 | 2;
  address: number;
  responseTimeoutMs: number;
  interByteTimeoutMs: number;
  setRts: boolean;
  setDtr: boolean;
};

export type MeterPortCheckResult = {
  ok: boolean;
  checkedAt: string;
  config: MeterCheckConfig;
  availablePorts: string[];
  portExists: boolean;
  portOpened: boolean;
  requestHex: string;
  responseHex: string | null;
  responseBytes: number;
  deviceResponded: boolean;
  crcValid: boolean | null;
  details: string;
  error?: string;
};

function parsePositiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) return fallback;
  return value;
}

function parseBoolean(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = raw.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(value)) return true;
  if (["0", "false", "no", "off"].includes(value)) return false;
  return fallback;
}

function parseNonNegativeInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) return fallback;
  return value;
}

function parseParity(raw: string | undefined): "none" | "even" | "odd" {
  if (raw === "even" || raw === "odd" || raw === "none") return raw;
  return "none";
}

function parseStopBits(raw: string | undefined): 1 | 2 {
  return raw === "2" ? 2 : 1;
}

function readConfig(): MeterCheckConfig {
  return {
    comPort: process.env.METER_COM_PORT ?? "COM3",
    baudRate: parsePositiveInt("METER_BAUD_RATE", 9600),
    dataBits: 8,
    parity: parseParity(process.env.METER_PARITY),
    stopBits: parseStopBits(process.env.METER_STOP_BITS),
    address: parseNonNegativeInt("METER_ADDRESS", 1),
    responseTimeoutMs: parsePositiveInt("METER_RESPONSE_TIMEOUT_MS", 300),
    interByteTimeoutMs: parsePositiveInt("METER_INTER_BYTE_TIMEOUT_MS", 30),
    setRts: parseBoolean("METER_SET_RTS", true),
    setDtr: parseBoolean("METER_SET_DTR", false),
  };
}

function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

// CRC16 (polynomial 0xA001), little-endian in frame.
function crc16(data: Uint8Array): number {
  let crc = 0xffff;

  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      const lsb = crc & 0x0001;
      crc >>= 1;
      if (lsb) crc ^= 0xa001;
    }
  }

  return crc & 0xffff;
}

function buildReadAddressFrame(address: number): Uint8Array {
  // Function 0x03, parameter 21 (network address), offset=0, tariff=0, detail=0.
  const payload = new Uint8Array([address & 0xff, 0x03, 21, 0, 0, 0]);
  const crc = crc16(payload);
  const lo = crc & 0xff;
  const hi = (crc >> 8) & 0xff;
  // Vendor protocol frames use CRC order HI-LO.
  return new Uint8Array([...payload, hi, lo]);
}

function verifyCrc(frame: Uint8Array): boolean {
  if (frame.length < 3) return false;
  const body = frame.subarray(0, frame.length - 2);
  const gotHi = frame[frame.length - 2]!;
  const gotLo = frame[frame.length - 1]!;
  const expected = crc16(body);
  return gotLo === (expected & 0xff) && gotHi === ((expected >> 8) & 0xff);
}

async function openPort(port: SerialPort): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.open((err) => (err ? reject(err) : resolve()));
  });
}

async function applyControlSignals(
  port: SerialPort,
  setRts: boolean,
  setDtr: boolean,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.set({ rts: setRts, dtr: setDtr }, (err) =>
      err ? reject(err) : resolve(),
    );
  });
}

async function closePort(port: SerialPort): Promise<void> {
  if (!port.isOpen) return;
  await new Promise<void>((resolve, reject) => {
    port.close((err) => (err ? reject(err) : resolve()));
  });
}

async function flushPort(port: SerialPort): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.flush((err) => (err ? reject(err) : resolve()));
  });
}

async function writePort(port: SerialPort, data: Uint8Array): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.write(Buffer.from(data), (err) => (err ? reject(err) : resolve()));
  });
  await new Promise<void>((resolve, reject) => {
    port.drain((err) => (err ? reject(err) : resolve()));
  });
}

async function readResponse(
  port: SerialPort,
  responseTimeoutMs: number,
  interByteTimeoutMs: number,
): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let interByteTimer: NodeJS.Timeout | undefined;

    const finish = (error?: Error) => {
      port.off("data", onData);
      port.off("error", onError);
      clearTimeout(overallTimer);
      if (interByteTimer) clearTimeout(interByteTimer);
      if (error) reject(error);
      else resolve(Buffer.concat(chunks));
    };

    const onError = (error: Error) => finish(error);

    const onData = (chunk: Buffer) => {
      chunks.push(chunk);
      if (interByteTimer) clearTimeout(interByteTimer);
      interByteTimer = setTimeout(() => finish(), interByteTimeoutMs);
    };

    const overallTimer = setTimeout(() => {
      finish(new Error("Response timeout"));
    }, responseTimeoutMs);

    port.on("data", onData);
    port.on("error", onError);
  });
}

export async function checkMeterPortAndDevice(
  configOverride?: Partial<MeterCheckConfig>,
): Promise<MeterPortCheckResult> {
  const checkedAt = new Date().toISOString();
  const config = { ...readConfig(), ...configOverride };
  const request = buildReadAddressFrame(config.address);
  const requestHex = toHex(request);
  const ports = await SerialPort.list();
  const availablePorts = ports.map((x) => x.path);
  const portExists = availablePorts.some(
    (path) => path.toUpperCase() === config.comPort.toUpperCase(),
  );

  if (!portExists) {
    return {
      ok: false,
      checkedAt,
      config,
      availablePorts,
      portExists: false,
      portOpened: false,
      requestHex,
      responseHex: null,
      responseBytes: 0,
      deviceResponded: false,
      crcValid: null,
      details: "Configured COM port not found in system.",
      error: `Port ${config.comPort} is not available.`,
    };
  }

  const port = new SerialPort({
    path: config.comPort,
    baudRate: config.baudRate,
    dataBits: config.dataBits,
    parity: config.parity,
    stopBits: config.stopBits,
    autoOpen: false,
  });
  let portOpened = false;

  try {
    await openPort(port);
    portOpened = true;
    await applyControlSignals(port, config.setRts, config.setDtr);
    await flushPort(port);
    await writePort(port, request);
    const response = await readResponse(
      port,
      config.responseTimeoutMs,
      config.interByteTimeoutMs,
    );
    const responseHex = toHex(response);
    const crcValid = response.length >= 5 ? verifyCrc(response) : false;

    return {
      ok: response.length > 0,
      checkedAt,
      config,
      availablePorts,
      portExists: true,
      portOpened,
      requestHex,
      responseHex,
      responseBytes: response.length,
      deviceResponded: response.length > 0,
      crcValid,
      details:
        response.length > 0
          ? "Port opened and device responded."
          : "Port opened, but no response data.",
    };
  } catch (error) {
    return {
      ok: false,
      checkedAt,
      config,
      availablePorts,
      portExists: true,
      portOpened,
      requestHex,
      responseHex: null,
      responseBytes: 0,
      deviceResponded: false,
      crcValid: null,
      details: "Port check failed during open/write/read.",
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    try {
      await closePort(port);
    } catch {
      // Keep result from primary operation; close failure is non-critical for check.
    }
  }
}
