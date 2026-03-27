import { useCallback, useEffect, useMemo, useState } from "react";
import {
  meterApi,
  type MeterBasicSnapshot,
  type MeterInfoSnapshot,
  type MeterInstantSnapshot,
  type MeterMainStatusSnapshot,
} from "../../../entities/meter/api/meterApi";

type MeterOverviewState = {
  info: MeterInfoSnapshot | null;
  basic: MeterBasicSnapshot | null;
  instant: MeterInstantSnapshot | null;
  mainStatus: MeterMainStatusSnapshot | null;
  chartHistory: {
    activeTotalKw: number[];
    activePhaseAKw: number[];
    activePhaseBKw: number[];
    activePhaseCKw: number[];
    reactiveTotalKvar: number[];
    reactivePhaseAKvar: number[];
    reactivePhaseBKvar: number[];
    reactivePhaseCKvar: number[];
  };
  loading: boolean;
  error: string | null;
  updatedAt: string | null;
};

const POLL_MS = 5000;

export function useMeterOverview() {
  const [state, setState] = useState<MeterOverviewState>({
    info: null,
    basic: null,
    instant: null,
    mainStatus: null,
    chartHistory: {
      activeTotalKw: [],
      activePhaseAKw: [],
      activePhaseBKw: [],
      activePhaseCKw: [],
      reactiveTotalKvar: [],
      reactivePhaseAKvar: [],
      reactivePhaseBKvar: [],
      reactivePhaseCKvar: [],
    },
    loading: true,
    error: null,
    updatedAt: null,
  });

  const load = useCallback(async () => {
    try {
      const [info, basic, instant, mainStatus] = await Promise.all([
        meterApi.readInfo(),
        meterApi.readBasic(),
        meterApi.readInstant(),
        meterApi.readMainStatus(),
      ]);
      setState((prev) => ({
        info,
        basic,
        instant,
        mainStatus,
        chartHistory: {
          activeTotalKw: [...prev.chartHistory.activeTotalKw, instant.activePowerW.total / 1000].slice(-40),
          activePhaseAKw: [...prev.chartHistory.activePhaseAKw, instant.activePowerW.phaseA / 1000].slice(-40),
          activePhaseBKw: [...prev.chartHistory.activePhaseBKw, instant.activePowerW.phaseB / 1000].slice(-40),
          activePhaseCKw: [...prev.chartHistory.activePhaseCKw, instant.activePowerW.phaseC / 1000].slice(-40),
          reactiveTotalKvar: [
            ...prev.chartHistory.reactiveTotalKvar,
            instant.reactivePowerVar.total / 1000,
          ].slice(-40),
          reactivePhaseAKvar: [
            ...prev.chartHistory.reactivePhaseAKvar,
            instant.reactivePowerVar.phaseA / 1000,
          ].slice(-40),
          reactivePhaseBKvar: [
            ...prev.chartHistory.reactivePhaseBKvar,
            instant.reactivePowerVar.phaseB / 1000,
          ].slice(-40),
          reactivePhaseCKvar: [
            ...prev.chartHistory.reactivePhaseCKvar,
            instant.reactivePowerVar.phaseC / 1000,
          ].slice(-40),
        },
        loading: false,
        error: null,
        updatedAt: new Date().toISOString(),
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const statusText = useMemo(() => {
    if (state.loading) return "Loading...";
    if (state.error) return "Disconnected";
    return "Connected";
  }, [state.loading, state.error]);

  return { ...state, statusText, reload: load };
}
