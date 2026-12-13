"use client";

import { useEffect, useState } from "react";
import type { FoodDTO, FoodPage } from "@/types/food";

type SearchState = {
  data: (FoodPage & { recent: FoodDTO[] }) | null;
  loading: boolean;
  error: string | null;
};

/** Debounced, cancellable search against /api/foods. Only runs while `enabled`. */
export function useFoodSearch(query: string, enabled: boolean, delay = 250): SearchState {
  const [state, setState] = useState<SearchState>({ data: null, loading: false, error: null });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await fetch(`/api/foods?${new URLSearchParams({ q: query.trim() })}`, { signal: controller.signal });
        if (res.status === 401) throw new Error("Your session has expired. Please sign in again.");
        if (!res.ok) throw new Error("Search failed. Please try again.");
        const data = (await res.json()) as SearchState["data"];
        setState({ data, loading: false, error: null });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState((s) => ({ ...s, loading: false, error: err instanceof Error ? err.message : "Search failed." }));
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled, delay]);

  return state;
}
