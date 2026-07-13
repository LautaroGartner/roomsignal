"use client";

import { CircleUserRound, Grid2X2, MessagesSquare, Sparkles, UsersRound } from "lucide-react";
import type { TabId } from "@/lib/types";

const items: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: "for-you", label: "For you", icon: Sparkles },
  { id: "people", label: "People", icon: UsersRound },
  { id: "room", label: "Room", icon: Grid2X2 },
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
