"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useCompare } from "@/lib/stores";

const CompareTrayPanel = dynamic(() => import("./CompareTrayPanel").then((m) => m.CompareTrayPanel), { ssr: false });

/**
 * On every page, so it stays small: the announcements of the compare buttons (a live region that must exist before
 * they happen) and, once something has been picked, the tray itself, loaded then with the catalogue it shows.
 */
export function CompareTray() {
  const cmp = useCompare();
  const [status, setStatus] = useState("");
  const [used, setUsed] = useState(false);
  const active = cmp.ids.length > 0;

  useEffect(() => {
    // stays mounted after the last pick is removed, so the "Compare cleared" undo can show
    // eslint-disable-next-line react-hooks/set-state-in-effect -- latch on first use
    if (active) setUsed(true);
  }, [active]);

  useEffect(() => {
    let t: number | undefined;
    const on = (e: Event) => {
      setStatus((e as CustomEvent<string>).detail);
      window.clearTimeout(t);
      t = window.setTimeout(() => setStatus(""), 4000);
    };
    window.addEventListener("xlevel:compare", on);
    return () => {
      window.removeEventListener("xlevel:compare", on);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
      {used || active ? <CompareTrayPanel status={status} /> : null}
    </>
  );
}
