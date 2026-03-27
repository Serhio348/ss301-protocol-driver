import { SerialPort } from "serialport";
import type { MeterCheckConfig } from "./port-check.js";

type ReadRequest = {
  address: number;
  functionCode: number;
  parameterCode: number;
  offset?: number;
  tariff?: number;
  detail?: number;
};

type ReadResponse = {
  address: number;
  functionCode: number;
  parameterCode: number;
  result: number;
  data: Uint8Array;
  rawHex: string;
};

export type MeterBasicSnapshot = {
  meterAddress: number;
  frequencyHz: number;
  energy: {
    ePlus: number;
    eMinus: number;
    rPlus: number;
    rMinus: number;
  };
};

function parseIntFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.trunc(value);
}

function parseBoolFromEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(v)) return true;
  if (["0", "false", "no", "off"].includes(v)) return false;
  return fallback;
}

function readConfig(): MeterCheckConfig {
  const parity = process.env.METER_PARITY;
  return {
    comPort: process.env.METER_COM_PORT ?? "COM8",
    baudRate: parseIntFromEnv("METER_BAUD_RATE", 9600),
    dataBits: 8,
    parity: parity === "even" || parity === "odd" ? parity : "none",
    stopBits: process.env.METER_STOP_BITS === "2" ? 2 : 1,
    address: parseIntFromEnv("METER_ADDRESS", 0),
    responseTimeoutMs: parseIntFromEnv("METER_RESPONSE_TIMEOUT_MS", 1000),
    interByteTimeoutMs: parseIntFromEnv("METER_INTER_BYTE_TIMEOUT_MS", 100),
    setRts: parseBoolFromEnv("METER_SET_RTS", true),
    setDtr: parseBoolFromEnv("METER_SET_DTR", false),
  };
}

function crc16(data: Uint8Array): number {
  let crc = 0xffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      const lsb = crc & 1;
      crc >>= 1;
      if (lsb) crc ^= 0xa001;
    }
  }
  return crc & 0xffff;
}

function verifyFrameCrc(frame: Uint8Array): boolean {
  if (frame.length < 6) return false;
  const body = frame.subarray(0, frame.length - 2);
  const gotHi = frame[frame.length - 2]!;
  const gotLo = frame[frame.length - 1]!;
  const expected = crc16(body);
  return gotLo === (expected & 0xff) && gotHi === ((expected >> 8) & 0xff);
}

function buildReadFrame(request: ReadRequest): Uint8Array {
  const payload = new Uint8Array([
    request.address & 0xff,
    request.functionCode & 0xff,
    request.parameterCode & 0xff,
    request.offset ?? 0,
    request.tariff ?? 0,
    request.detail ?? 0,
  ]);
  const crc = crc16(payload);
  const hi = (crc >> 8) & 0xff;
  const lo = crc & 0xff;
  return new Uint8Array([...payload, hi, lo]);
}

function parseReadResponse(frame: Uint8Array): ReadResponse {
  if (!verifyFrameCrc(frame)) {
    throw new Error("Invalid CRC in response frame");
  }
  if (frame.length < 6) {
    throw new Error("Response frame is too short");
  }
  const address = frame[0]!;
  const functionCode = frame[1]!;
  const parameterCode = frame[2]!;
  const result = frame[3]!;
  const data = frame.subarray(4, frame.length - 2);
  return {
    address,
    functionCode,
    parameterCode,
    result,
    data,
    rawHex: Buffer.from(frame).toString("hex"),
  };
}

async function openPort(config: MeterCheckConfig): Promise<SerialPort> {
  const port = new SerialPort({
    path: config.comPort,
    baudRate: config.baudRate,
    dataBits: config.dataBits,
    parity: config.parity,
    stopBits: config.stopBits,
    autoOpen: false,
  });
  await new Promise<void>((resolve, reject) => {
    port.open((err) => (err ? reject(err) : resolve()));
  });
  await new Promise<void>((resolve, reject) => {
    port.set({ rts: config.setRts, dtr: config.setDtr }, (err) =>
      err ? reject(err) : resolve(),
    );
  });
  return port;
}

async function closePort(port: SerialPort): Promise<void> {
  if (!port.isOpen) return;
  await new Promise<void>((resolve) => {
    port.close(() => resolve());
  });
}

async function flushPort(port: SerialPort): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.flush((err) => (err ? reject(err) : resolve()));
  });
}

async function writePort(port: SerialPort, frame: Uint8Array): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    port.write(Buffer.from(frame), (err) => (err ? reject(err) : resolve()));
  });
  await new Promise<void>((resolve, reject) => {
    port.drain((err) => (err ? reject(err) : resolve()));
  });
}

async function readPortResponse(
  port: SerialPort,
  responseTimeoutMs: number,
  interByteTimeoutMs: number,
): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let interTimer: NodeJS.Timeout | undefined;
    let done = false;

    const finish = (error?: Error) => {
      if (done) return;
      done = true;
      port.off("data", onData);
      port.off("error", onError);
      clearTimeout(overallTimer);
      if (interTimer) clearTimeout(interTimer);
      if (error) reject(error);
      else resolve(Buffer.concat(chunks));
    };

    const onError = (error: Error) => finish(error);
    const onData = (chunk: Buffer) => {
      chunks.push(chunk);
      if (interTimer) clearTimeout(interTimer);
      interTimer = setTimeout(() => finish(), interByteTimeoutMs);
    };

    const overallTimer = setTimeout(
      () => finish(new Error("Response timeout")),
      responseTimeoutMs,
    );

    port.on("data", onData);
    port.on("error", onError);
  });
}

function decodeFloatLE(bytes: Uint8Array, offset: number): number {
  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset + offset,
    bytes.byteLength - offset,
  );
  return view.getFloat32(0, true);
}

async function sendRead(port: SerialPort, config: MeterCheckConfig, req: ReadRequest) {
  const frame = buildReadFrame(req);
  await flushPort(port);
  await writePort(port, frame);
  const rx = await readPortResponse(
    port,
    config.responseTimeoutMs,
    config.interByteTimeoutMs,
  );
  const parsed = parseReadResponse(rx);
  if (parsed.result !== 0) {
    throw new Error(
      `Meter returned non-zero result: ${parsed.result} for param ${parsed.parameterCode}`,
    );
  }
  return parsed;
}

export async function readMeterBasicSnapshot(): Promise<MeterBasicSnapshot> {
  const config = readConfig();
  const port = await openPort(config);

  try {
    const addressResponse = await sendRead(port, config, {
      address: config.address,
      functionCode: 0x03,
      parameterCode: 21,
    });
    if (addressResponse.data.length < 1) {
      throw new Error("Address response has no data");
    }

    const frequencyResponse = await sendRead(port, config, {
      address: config.address,
      functionCode: 0x04,
      parameterCode: 13,
    });
    if (frequencyResponse.data.length < 4) {
      throw new Error("Frequency response has invalid length");
    }

    const energyResponse = await sendRead(port, config, {
      address: config.address,
      functionCode: 0x04,
      parameterCode: 1,
      detail: 0,
    });
    if (energyResponse.data.length < 16) {
      throw new Error("Energy response has invalid length");
    }

    return {
      meterAddress: addressResponse.data[0]!,
      frequencyHz: decodeFloatLE(frequencyResponse.data, 0),
      energy: {
        ePlus: decodeFloatLE(energyResponse.data, 0),
        eMinus: decodeFloatLE(energyResponse.data, 4),
        rPlus: decodeFloatLE(energyResponse.data, 8),
        rMinus: decodeFloatLE(energyResponse.data, 12),
      },
    };
  } finally {
    await closePort(port);
  }
}
