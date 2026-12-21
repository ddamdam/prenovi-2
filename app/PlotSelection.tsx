"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Parcel, XY } from "./plotGeometry";

type Selection = { parcel: Parcel; model?: string; rect?: XY[] };
const PlotContext = createContext<{
  selection: Selection | null;
  save: (value: Selection | null) => void;
}>(null!);
const key = "prenovi.plot.v1";
export function PlotProvider({ children }: { children: ReactNode }) {
  const [selection, set] = useState<Selection | null>(null);
  useEffect(() => {
    try {
      const parcel = JSON.parse(sessionStorage.getItem(key) || "null");
      if (
        parcel?.id &&
        parcel.rings?.length &&
        parcel.rings.every(
          (r: unknown[]) =>
            Array.isArray(r) &&
            r.length >= 4 &&
            r.every(
              (p) =>
                Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
            ),
        )
      ) {
        set({ parcel });
      }
    } catch {
      /* Storage may be disabled. */
    }
  }, []);
  function save(value: Selection | null) {
    set(value);
    // Store only the boundary. The model stays in memory.
    try {
      if (value) sessionStorage.setItem(key, JSON.stringify(value.parcel));
      else sessionStorage.removeItem(key);
    } catch {
      /* The in-memory selection still works. */
    }
  }
  return (
    <PlotContext.Provider value={{ selection, save }}>
      {children}
    </PlotContext.Provider>
  );
}
export const usePlot = () => useContext(PlotContext);
