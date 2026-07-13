"use client";

import { CircleUserRound, MessagesSquare, Signal, UsersRound } from "lucide-react";
import type { TabId } from "@/lib/types";

const items: { id: TabId; label: string; icon: typeof Signal }[] = [
  { id: "for-you", label: "Signal", icon: Signal },
  { id: "people", label: "People", icon: UsersRound },
  { id: "messages", label: "Messages", icon: MessagesSquare },
  { id: "you", label: "You", icon: CircleUserRound },
];

export function AppNavigation({ active, onChange, unread }: { active: TabId; onChange: (id: TabId) => void; unread: number }) {
  return (
    <nav className="app-nav" aria-label="Main navigation">
      {items.map(({ id, label, icon: Icon }) => (
        <button key={id} className={active === id ? "active" : ""} onClick={() => onChange(id)} aria-current={active === id ? "page" : undefined}>
          <span className="nav-icon"><Icon />{id === "messages" && unread > 0 && <i />}</span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
