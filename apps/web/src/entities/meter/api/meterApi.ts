import { fetchSnapshot } from "../../../shared/lib/api";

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

export type MeterInstantSnapshot = {
  activePowerW: { total: number; phaseA: number; phaseB: number; phaseC: number };
  reactivePowerVar: { total: number; phaseA: number; phaseB: number; phaseC: number };
  voltageV: { phaseA: number; phaseB: number; phaseC: number };
  currentA: { phaseA: number; phaseB: number; phaseC: number };
  powerFactor: { phaseA: number; phaseB: number; phaseC: number };
  frequencyHz: number;
};

export type MeterInfoSnapshot = {
  deviceType: string;
  serialNumber: string;
  softwareVersion: string;
  networkAddress: number;
  portConfig: {
    baudRate: number;
    interfaceType: number;
    dataBits: number;
    parity: number;
    stopBits: number;
  };
  constants: {
    telemetryImpPerKwh: number;
    energyWeightMilliWh: number;
    ki: number;
    ku: number;
  };
};

export type MeterMainStatusSnapshot = {
  meterDateTime: string;
  quadrantCode: number;
  tariffCode: number;
  seasonCode: number;
  batteryLevelCode: number;
  rawStatusHex: string;
};

export const meterApi = {
  readBasic: () => fetchSnapshot<MeterBasicSnapshot>("/meter/read/basic"),
  readInstant: () => fetchSnapshot<MeterInstantSnapshot>("/meter/instant"),
  readInfo: () => fetchSnapshot<MeterInfoSnapshot>("/meter/info"),
  readMainStatus: () => fetchSnapshot<MeterMainStatusSnapshot>("/meter/main-status"),
};
