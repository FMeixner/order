/* Heutiges Datum, auch wenn die App über Nacht offen bleibt (2.1.1): prüft jede Minute und beim Zurückkehren */
import { useEffect, useState } from "react";
import { isoDate } from "../engine/plan";

export function useToday(): string {
  const [today, setToday] = useState(() => isoDate(new Date()));
  useEffect(() => {
    const check = () => setToday(isoDate(new Date()));
    const id = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, []);
  return today;
}
