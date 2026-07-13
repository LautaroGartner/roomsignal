"use client";

import { useEffect } from "react";
import { getBrowserSupabase } from "./supabase/browser";
import type { ChatMessage } from "./types";

type MessageBroadcast = {
  payload: {
    record: { id: string; sender_id: string; body: string; created_at: string };
  };
};

export function useRealtimeMessages(conversationId: string | null, onMessage: (message: ChatMessage) => void) {
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase || !conversationId) return;

    const channel = supabase
      .channel(`conversation:${conversationId}`, { config: { private: true } })
      .on("broadcast", { event: "message_created" }, ({ payload }: MessageBroadcast) => {
        const record = payload.record;
        onMessage({ id: record.id, senderId: record.sender_id, body: record.body, createdAt: new Date(record.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
      })
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, [conversationId, onMessage]);
}
