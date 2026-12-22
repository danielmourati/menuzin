import { describe, expect, it } from "vitest";
import { getTodayHoursLabel } from "../src/lib/store-hours";

const tuesdayAtEightPm = new Date("2026-12-22T20:00:00-03:00");

describe("horário do aviso de loja fechada", () => {
  it("usa o intervalo configurado para hoje, sem horário fixo da referência", () => {
    const schedule = [{ weekday: 2, enabled: true, open: "17:30", close: "23:30" }];
    expect(getTodayHoursLabel(schedule, tuesdayAtEightPm)).toBe("17:30 às 23:30");
  });

  it("informa quando a loja não abre no dia atual", () => {
    const schedule = [
      { weekday: 1, enabled: true, open: "18:00", close: "23:00" },
      { weekday: 2, enabled: false, open: "17:30", close: "23:30" },
    ];
    expect(getTodayHoursLabel(schedule, tuesdayAtEightPm)).toBe("Fechado hoje");
  });

  it("não inventa horário quando nenhum dia está configurado", () => {
    expect(getTodayHoursLabel([], tuesdayAtEightPm)).toBe("Horário não informado");
  });
});
