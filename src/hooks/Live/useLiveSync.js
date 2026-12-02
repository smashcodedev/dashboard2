import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { compareDates } from "../../utils/pkTime";

const sortLikeFetch = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => compareDates(a.date, b.date, "desc"));

/**
 * Keeps the two big lists live (purchases and sales): one listener each, so a change made in another browser
 * shows within seconds, and after the first load only the changed documents are read (not the whole collection again).
 * Listeners are closed when the layout unmounts (logout). Data goes into the same query cache the pages already use.
 */
export function useLiveSync(enabled = true) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled) return undefined;
    const stops = [["inventory", "inventory"], ["sales", "sales"]].map(([key, name]) =>
      onSnapshot(
        collection(db, name),
        (snap) => {
          if (snap.metadata.hasPendingWrites && snap.metadata.fromCache) return; // our own unsent write: wait for the server copy
          qc.setQueryData([key], sortLikeFetch(snap));
          if (key === "inventory" || key === "sales") qc.invalidateQueries({ queryKey: ["stockMovements"] }); // a stock change also wrote history lines
        },
        (err) => console.error(`Live ${name} listener failed:`, err),
      ),
    );
    return () => stops.forEach((s) => s());
  }, [qc, enabled]);
}
