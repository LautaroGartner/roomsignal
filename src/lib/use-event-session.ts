"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase, isSupabaseConfigured } from "./supabase/browser";

type SessionState = {
  ready: boolean;
  mode: "live" | "demo";
  userId: string | null;
  isAnonymous: boolean;
};

export function useEventSession(): SessionState {
  const [state, setState] = useState<SessionState>({
    ready: false,
    mode: isSupabaseConfigured() ? "live" : "demo",
    userId: null,
    isAnonymous: false,
  });

  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      const existing =
        localStorage.getItem("roomsignal-demo-user") || crypto.randomUUID();
      localStorage.setItem("roomsignal-demo-user", existing);
      queueMicrotask(() =>
        setState({
          ready: true,
          mode: "demo",
          userId: existing,
          isAnonymous: true,
        }),
      );
      return;
    }

    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      let userId = data.session?.user.id ?? null;
      let isAnonymous = data.session?.user.is_anonymous ?? false;
      if (!userId) {
        const { data: anonymous, error } =
          await supabase.auth.signInAnonymously();
        if (error) throw error;
        userId = anonymous.user?.id ?? null;
        isAnonymous = true;
      }
      if (active) setState({ ready: true, mode: "live", userId, isAnonymous });
    })().catch(
      () =>
        active &&
        setState({
          ready: true,
          mode: "demo",
          userId: null,
          isAnonymous: true,
        }),
    );

    return () => {
      active = false;
    };
  }, []);

  return state;
}
