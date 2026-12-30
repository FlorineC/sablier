/** Tests du domaine — Planning en grosse maille (P). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import type { AgendaBlock, AgendaDay } from "../../src/domain/index.ts";
import { T0, edit, synced } from "./helpers.ts";

const MARDI = "2026-11-17", MERCREDI = "2026-11-18";
const dev: AgendaBlock = { start: "08:00", end: "09:30", title: "Parcours dev", kind: "study" };
const sport: AgendaBlock = { start: "12:00", end: "13:00", title: "Sport", kind: "sport" };
const day = (id: string, ...blocks: AgendaBlock[]): AgendaDay => ({ id, blocks });

spec("P1", "semaine : du lundi au dimanche, y compris au changement d'année et d'heure", () => {
  expect(C.weekOf(MARDI)).toEqual(["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"]);
  expect(C.weekOf("2026-11-22")[0]).toBe("2026-11-16");
  expect(C.weekOf("2027-01-01")[0]).toBe("2026-12-28");
  expect(C.weekOf("2027-03-28")[6]).toBe("2027-03-28");
  expect(C.addDays("2026-12-31", 1)).toBe("2027-01-01");
});

spec("P1", "heures montrées : arrondies autour des blocs, 8 h – 20 h au moins", () => {
  expect(C.hoursShown([])).toEqual({ from: 8, to: 20 });
  expect(C.hoursShown([day(MARDI, { ...dev, start: "06:30" }, { ...sport, start: "21:00", end: "22:15" })])).toEqual({ from: 6, to: 23 });
  expect(C.hoursShown([day(MARDI, { ...sport, start: "22:00", end: "24:00" })])).toEqual({ from: 8, to: 24 });
});

spec("P3", "écrire des jours remplace ces jours et laisse les autres", () => {
  let s = C.setAgendaDays(C.createState(), [day(MARDI, dev), day(MERCREDI, sport)], MARDI);
  s = C.setAgendaDays(s, [day(MARDI, sport)], MARDI);
  expect(C.agendaDay(s, MARDI)!.blocks).toEqual([sport]);
  expect(C.agendaDay(s, MERCREDI)!.blocks).toEqual([sport]);
  expect(s.agenda.map((d) => d.id)).toEqual([MARDI, MERCREDI]);
  expect(C.setAgendaDays(s, [day(MARDI, sport)], MARDI)).toBe(s); // rien ne change
  expect(C.agendaDay(C.setAgendaDays(s, [day(MARDI)], MARDI), MARDI)).toBeNull(); // sans bloc : le jour est vidé
});

spec("P3", "les jours trop anciens ou trop lointains ne sont pas gardés", () => {
  const s = C.setAgendaDays(C.createState(), [day("2026-10-01", dev), day(MARDI, dev), day("2027-06-01", dev)], MARDI);
  expect(s.agenda.map((d) => d.id)).toEqual([MARDI]);
});

spec("P4", "enregistré et relu à l'identique ; données abîmées ignorées", () => {
  const s = C.setAgendaDays(C.createState(), [{ id: MARDI, label: "télétravail", blocks: [dev, { ...sport, note: "avec les collègues" }] }], MARDI);
  expect(C.normalizeState(JSON.parse(JSON.stringify(s))).agenda).toEqual(s.agenda);
  expect(C.normalizeState({ lists: [] }).agenda).toEqual([]);
  const raw = [
    { id: "hier", blocks: [dev] },
    { id: MARDI, blocks: [{ ...sport, start: "14:00" }, { ...dev, kind: "inconnu" }, { ...dev, title: " " }, null, { ...sport }] },
    { id: MARDI, blocks: [dev] },
    { id: MERCREDI, blocks: "non" },
  ];
  expect(C.normalizeState({ lists: [], agenda: raw }).agenda).toEqual([day(MARDI, { ...dev, kind: "other" }, sport)]);
});

spec("P4", "fusion : chaque appareil garde les jours qu'il a changés", () => {
  const first = synced();
  const base = edit(first, C.setAgendaDays(first, [day(MARDI, dev), day(MERCREDI, dev)], MARDI), T0 + 1000, "claude");
  const local = edit(base, C.setAgendaDays(base, [day(MERCREDI, sport)], MARDI), T0 + 2000, "pc");
  const remote = edit(base, C.setAgendaDays(base, [day(MARDI, sport)], MARDI), T0 + 3000, "claude");
  const { state } = C.mergeStates(local, remote, base, T0 + 4000, "pc");
  expect(state.agenda).toEqual([day(MARDI, sport), day(MERCREDI, sport)]);
  // un jour vidé d'un côté ne revient pas
  const emptied = edit(base, C.setAgendaDays(base, [day(MARDI)], MARDI), T0 + 3000, "claude");
  expect(C.mergeStates(local, emptied, base, T0 + 4000, "pc").state.agenda).toEqual([day(MERCREDI, sport)]);
});
