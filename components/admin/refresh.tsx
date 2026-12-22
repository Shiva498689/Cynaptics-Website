"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Fetches the page's data again every few seconds while it is in view. What is being typed stays. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => document.hidden || router.refresh(), 10_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
