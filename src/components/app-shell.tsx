"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  Copy,
  Gift,
  LogIn,
  MessagesSquare,
  Search,
  Send,
  Settings2,
  Signal,
  UserRoundCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { BrandMark, Avatar } from "./brand";
import { AppNavigation } from "./bottom-nav";
import {
  conversations as initialConversations,
  currentUser,
  people,
} from "@/lib/demo-data";
import type { ChatMessage, Conversation, Person, TabId } from "@/lib/types";
import { useEventSession } from "@/lib/use-event-session";
import {
  getBrowserSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase/browser";
import { useRealtimeMessages } from "@/lib/use-realtime-messages";

type ProfileRow = {
  id: string;
  display_name: string;
  headline: string;
  building: string;
  offering: string;
  seeking: string;
};
type MemberRow = {
  user_id: string;
  is_available: boolean;
  last_seen_at: string;
};
type MatchRow = {
  user_a: string;
  user_b: string;
  score: number;
  explanation: string;
};
type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};
type ConversationMembershipRow = {
  conversation_id: string;
  last_read_at: string | null;
};
type PeerRow = { conversation_id: string; user_id: string };

function Header({
  eventName,
  activeCount,
  mode,
}: {
  eventName: string | null;
  activeCount: number;
  mode: "live" | "demo";
}) {
  return (
    <header className="mobile-header">
      <div className="event-identity">
        <BrandMark size={30} />
        <div>
          <strong>Room Signal</strong>
          <span>{eventName ?? "Find your room"}</span>
        </div>
      </div>
      {eventName && (
        <div className="live-count">
          <i />
          {activeCount} <span>here</span>
        </div>
      )}
      <span className={`mode-dot ${mode}`}>{mode}</span>
    </header>
  );
}

function Recommendation({
  person,
  onMessage,
}: {
  person: Person;
  onMessage: () => void;
}) {
  return (
    <article className="recommendation expanded signal-card">
      <div className="recommendation-head">
        <Avatar initials={person.initials} active={person.active} size="lg" />
        <span className="person-title">
          <strong>{person.name}</strong>
          <small>{person.role}</small>
        </span>
        <span className="signal-score">
          <Signal />
          {person.score > 50 ? `${person.score} match` : "Suggested"}
        </span>
      </div>
      <div className="recommendation-detail">
        <p>{person.why}</p>
        <dl className="signal-fields">
          <div>
            <dt><Gift />Offers</dt>
            <dd>{person.offer || "A useful perspective"}</dd>
          </div>
          <div>
            <dt><Search />Looking for</dt>
            <dd>{person.need || "The right collaborator"}</dd>
          </div>
        </dl>
        <div className="recommendation-actions">
          <button className="button-primary" onClick={onMessage}>
            <Send />
            Message
          </button>
        </div>
      </div>
    </article>
  );
}

function ForYou({
  onMessage,
  onSeeEveryone,
  peopleData,
  eventCode,
  roomPhase,
}: {
  onMessage: (person: Person) => void;
  onSeeEveryone: () => void;
  peopleData: Person[];
  eventCode: string | null;
  roomPhase: "loading" | "none" | "joined" | "error";
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const join = () => {
    const normalized = code.trim().toUpperCase();
    if (normalized) router.push(`/join/${encodeURIComponent(normalized)}`);
  };

  if (roomPhase === "loading") {
    return <section className="screen state-screen"><BrandMark size={38} /><h1>Loading your room…</h1></section>;
  }
  if (roomPhase === "error") {
    return <section className="screen state-screen"><Signal /><h1>Couldn’t load your room</h1><p>Check your connection and try again.</p><button className="button-secondary" onClick={() => location.reload()}>Try again</button></section>;
  }
  if (roomPhase === "none") {
    return (
      <section className="screen join-room-state">
        <h1>Who should you meet here?</h1>
        <p>Enter the room code from the event. It takes about a minute to get your first signal.</p>
        <label className="room-code-field">
          <span>Room code</span>
          <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} onKeyDown={(event) => event.key === "Enter" && join()} placeholder="ROSARIO-26" autoCapitalize="characters" autoCorrect="off" />
        </label>
        <button className="button-primary room-join-button" disabled={!code.trim()} onClick={join}><LogIn />Join room</button>
      </section>
    );
  }

  const person = peopleData[0];
  return (
    <section className="screen for-you">
      <div className="screen-heading">
        <div>
          <h1>Your next conversation</h1>
          <p>One useful person at a time.</p>
        </div>
      </div>
      {person ? (
        <>
          <Recommendation person={person} onMessage={() => onMessage(person)} />
          <button className="see-everyone" onClick={onSeeEveryone}>See everyone<ChevronRight /></button>
        </>
      ) : (
        <div className="waiting-state">
          <Signal />
          <h2>You’re in.</h2>
          <p>Your first signal appears when another attendee joins this room.</p>
          <button onClick={() => navigator.clipboard.writeText(`${location.origin}/join/${eventCode ?? ""}`)}><Copy />Copy invite link</button>
        </div>
      )}
    </section>
  );
}

function PeopleScreen({
  onMessage,
  peopleData,
}: {
  onMessage: (person: Person) => void;
  peopleData: Person[];
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      peopleData.filter((person) =>
        `${person.name} ${person.role} ${person.tags.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [peopleData, query],
  );
  return (
    <section className="screen">
      <div className="screen-heading">
        <div>
          <h1>People in the room</h1>
          <p>Search by what they build, offer or need.</p>
        </div>
      </div>
      <label className="search-field">
        <Search />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people, skills, interests"
        />
        <kbd>⌘K</kbd>
      </label>
      <div className="people-list">
        {filtered.map((person) => (
          <button
            key={person.id}
            className="person-row"
            onClick={() => onMessage(person)}
          >
            <Avatar initials={person.initials} active={person.active} />
            <span>
              <strong>{person.name}</strong>
              <small>
                {person.role} · {person.offer}
              </small>
              <em>{person.tags.slice(0, 2).join(" / ")}</em>
            </span>
            <span className="match-score">
              {person.score > 50 ? person.score : "New"}
              <small>{person.score > 50 ? "match" : "signal"}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
    </section>
  );
}

function ConversationList({
  conversations,
  selected,
  onSelect,
}: {
  conversations: Conversation[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const filteredConversations = conversations.filter((conversation) =>
    conversation.person.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="conversation-list">
      <div className="messages-title">
        <h1>Messages</h1>
      </div>
      <label className="search-field">
        <Search />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations"
        />
      </label>
      {filteredConversations.map((conversation) => (
          <button
            key={conversation.id}
            className={`conversation-row ${selected === conversation.id ? "selected" : ""}`}
            onClick={() => onSelect(conversation.id)}
          >
            <Avatar
              initials={conversation.person.initials}
              active={conversation.person.active}
            />
            <span>
              <strong>{conversation.person.name}</strong>
              <small>{conversation.preview}</small>
            </span>
            <time>{conversation.time}</time>
            {conversation.unread > 0 && <b>{conversation.unread}</b>}
          </button>
        ))}
      {filteredConversations.length === 0 && (
        <div className="conversation-empty">
          <MessagesSquare />
          <strong>{query ? "No conversations found" : "No messages yet"}</strong>
          <p>{query ? "Try another name." : "Open People and message someone worth meeting."}</p>
        </div>
      )}
    </div>
  );
}

function Thread({
  conversation,
  onSend,
  onBack,
}: {
  conversation: Conversation;
  onSend: (body: string) => void;
  onBack: () => void;
}) {
  const [body, setBody] = useState("");
  const submit = () => {
    if (!body.trim()) return;
    onSend(body.trim());
    setBody("");
  };
  return (
    <div className="thread">
      <header className="thread-header">
        <button className="mobile-back" onClick={onBack}>
          ‹
        </button>
        <Avatar
          initials={conversation.person.initials}
          active={conversation.person.active}
        />
        <span>
          <strong>{conversation.person.name}</strong>
          <small>
            {conversation.person.role} · <em>online</em>
          </small>
        </span>
        <button className="icon-button">
          <Settings2 />
        </button>
      </header>
      <div className="match-context">
        <UserRoundCheck />
        <span>{conversation.person.why}</span>
      </div>
      <div className="message-stream">
        <div className="day-divider">Today</div>
        {conversation.messages.map((message) => (
          <div
            key={message.id}
            className={`message ${message.senderId === "you" ? "mine" : ""}`}
          >
            <div className="message-meta">
              <strong>
                {message.senderId === "you" ? "You" : conversation.person.name}
              </strong>
              <time>{message.createdAt}</time>
            </div>
            <p>{message.body}</p>
          </div>
        ))}
      </div>
      <div className="composer">
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && submit()}
          placeholder={`Message ${conversation.person.name.split(" ")[0]}…`}
        />
        <button
          onClick={submit}
          disabled={!body.trim()}
          aria-label="Send message"
        >
          <Send />
        </button>
      </div>
    </div>
  );
}

function MessagesScreen({
  conversations,
  selectedId,
  onSelect,
  onSend,
  onBack,
}: {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSend: (body: string) => void;
  onBack: () => void;
}) {
  const selected = conversations.find((item) => item.id === selectedId) ?? null;
  return (
    <section className={`messages-screen ${selected ? "has-thread" : ""}`}>
      <ConversationList
        conversations={conversations}
        selected={selectedId}
        onSelect={onSelect}
      />
      {selected && (
        <Thread conversation={selected} onSend={onSend} onBack={onBack} />
      )}
    </section>
  );
}

function YouScreen({
  mode,
  isAnonymous,
  profile,
  available,
  onAvailabilityChange,
}: {
  mode: "live" | "demo";
  isAnonymous: boolean;
  profile: ProfileRow | null;
  available: boolean;
  onAvailabilityChange: (available: boolean) => void;
}) {
  const [email, setEmail] = useState("");
  const [claimState, setClaimState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const claimProfile = async () => {
    const supabase = getBrowserSupabase();
    if (!supabase || !email.trim()) return;
    setClaimState("sending");
    const { error } = await supabase.auth.updateUser({ email: email.trim() });
    setClaimState(error ? "error" : "sent");
  };
  const visibleProfile = profile
    ? {
        name: profile.display_name,
        initials: profile.display_name
          .split(/\s+/)
          .map((part) => part[0])
          .join("")
          .slice(0, 2)
          .toUpperCase(),
        role: profile.headline,
        building: profile.building,
        offer: profile.offering,
        need: profile.seeking,
      }
    : currentUser;
  return (
    <section className="screen profile-screen">
      <div className="profile-intro">
        <Avatar initials={visibleProfile.initials} active={available} size="lg" />
        <div>
          <h1>{visibleProfile.name}</h1>
          <p>{visibleProfile.role}</p>
        </div>
      </div>
      <div className="profile-section">
        <label className="availability">
          <span>
            <strong>Open to meeting</strong>
            <small>People can send you an introduction.</small>
          </span>
          <input
            type="checkbox"
            checked={available}
            onChange={(event) => onAvailabilityChange(event.target.checked)}
          />
          <i />
        </label>
      </div>
      <dl className="profile-fields">
        <div>
          <dt>Building</dt>
          <dd>{visibleProfile.building}</dd>
        </div>
        <div>
          <dt>Can help with</dt>
          <dd>{visibleProfile.offer}</dd>
        </div>
        <div>
          <dt>Looking for</dt>
          <dd>{visibleProfile.need}</dd>
        </div>
      </dl>
      <div className="session-panel">
        <small>Session</small>
        <strong>
          {mode === "live" && !isAnonymous
            ? "Synced to your account"
            : "Saved on this device"}
        </strong>
        <p>
          {mode === "demo"
            ? "Connect Supabase to sync across devices and enable live event messaging."
            : isAnonymous
              ? "Add an email to recover this profile on another device."
              : "Your event profile is private to room members."}
        </p>
        {mode === "live" && isAnonymous && (
          <div className="claim-profile">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <button
              onClick={() => void claimProfile()}
              disabled={!email.trim() || claimState === "sending"}
            >
              {claimState === "sent"
                ? "Check your email"
                : claimState === "sending"
                  ? "Sending…"
                  : "Keep my profile"}
            </button>
            {claimState === "error" && (
              <em>Could not send the confirmation email.</em>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function AppShell() {
  const session = useEventSession();
  const [tab, setTab] = useState<TabId>("for-you");
  const [items, setItems] = useState<Conversation[]>(() =>
    isSupabaseConfigured() ? [] : initialConversations,
  );
  const [peopleData, setPeopleData] = useState<Person[]>(() =>
    isSupabaseConfigured() ? [] : people,
  );
  const [eventId, setEventId] = useState<string | null>(null);
  const [eventName, setEventName] = useState<string | null>(null);
  const [eventCode, setEventCode] = useState<string | null>(null);
  const [ownProfile, setOwnProfile] = useState<ProfileRow | null>(null);
  const [ownAvailable, setOwnAvailable] = useState(true);
  const [activeCount, setActiveCount] = useState(0);
  const [roomPhase, setRoomPhase] = useState<
    "loading" | "none" | "joined" | "error"
  >(isSupabaseConfigured() ? "loading" : "joined");
  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);

  useEffect(() => {
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker.register("/sw.js");
  }, []);
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase || session.mode !== "live" || !session.userId) return;
    let active = true;
    void (async () => {
      setItems([]);
      setPeopleData([]);
      const { data: memberships, error: membershipError } = await supabase
        .from("event_members")
        .select("event_id,is_available")
        .eq("user_id", session.userId)
        .eq("status", "active")
        .order("joined_at", { ascending: false })
        .limit(1);
      if (membershipError) throw membershipError;
      const liveEventId = memberships?.[0]?.event_id as string | undefined;
      if (!liveEventId || !active) {
        if (active) setRoomPhase("none");
        return;
      }
      setEventId(liveEventId);
      setOwnAvailable(memberships?.[0]?.is_available ?? true);

      const [{ data: event }, { count }, { data: profile }] = await Promise.all([
        supabase
          .from("events")
          .select("name,join_code")
          .eq("id", liveEventId)
          .single(),
        supabase
          .from("event_members")
          .select("user_id", { count: "exact", head: true })
          .eq("event_id", liveEventId)
          .eq("status", "active"),
        supabase
          .from("profiles")
          .select("id,display_name,headline,building,offering,seeking")
          .eq("id", session.userId)
          .single(),
      ]);
      if (!active) return;
      setEventName(event?.name ?? "Event room");
      setEventCode(event?.join_code ?? null);
      setActiveCount(count ?? 1);
      setOwnProfile((profile as ProfileRow | null) ?? null);

      const [{ data: rawMembers }, { data: rawMatches }] = await Promise.all([
        supabase
          .from("event_members")
          .select("user_id,is_available,last_seen_at")
          .eq("event_id", liveEventId)
          .eq("status", "active")
          .neq("user_id", session.userId),
        supabase
          .from("matches")
          .select("user_a,user_b,score,explanation")
          .eq("event_id", liveEventId)
          .or(`user_a.eq.${session.userId},user_b.eq.${session.userId}`)
          .order("score", { ascending: false }),
      ]);
      const members = (rawMembers ?? []) as MemberRow[];
      const memberIds = members.map((member) => member.user_id);
      const { data: rawProfiles } = memberIds.length
        ? await supabase
            .from("profiles")
            .select("id,display_name,headline,building,offering,seeking")
            .in("id", memberIds)
        : { data: [] };
      const matches = (rawMatches ?? []) as MatchRow[];
      const profiles = (rawProfiles ?? []) as ProfileRow[];
      const mappedPeople = profiles
        .map((profile) => {
          const member = members.find((item) => item.user_id === profile.id);
          const match = matches.find(
            (item) => item.user_a === profile.id || item.user_b === profile.id,
          );
          return {
            id: profile.id,
            name: profile.display_name,
            initials: profile.display_name
              .split(/\s+/)
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase(),
            role: profile.headline,
            building: profile.building,
            offer: profile.offering,
            need: profile.seeking,
            why:
              match?.explanation ??
              `You may be able to help each other at this event.`,
            tags: [profile.offering, profile.seeking].filter(Boolean),
            active: member
              ? Date.now() - new Date(member.last_seen_at).getTime() <
                  5 * 60_000 && member.is_available
              : false,
            lastActive: member?.is_available ? "Available" : "Away",
            score: match?.score ?? 50,
          } satisfies Person;
        })
        .sort((a, b) => b.score - a.score);
      if (active) {
        setPeopleData(mappedPeople);
        setRoomPhase("joined");
      }

      const { data: rawConversationMemberships } = await supabase
        .from("conversation_members")
        .select("conversation_id,last_read_at")
        .eq("user_id", session.userId);
      const conversationMemberships = (rawConversationMemberships ??
        []) as ConversationMembershipRow[];
      const conversationIds = conversationMemberships.map(
        (row) => row.conversation_id,
      );
      if (!conversationIds.length || !active) return;
      const [{ data: rawPeers }, { data: rawMessages }] = await Promise.all([
        supabase
          .from("conversation_members")
          .select("conversation_id,user_id")
          .in("conversation_id", conversationIds)
          .neq("user_id", session.userId),
        supabase
          .from("messages")
          .select("id,conversation_id,sender_id,body,created_at")
          .in("conversation_id", conversationIds)
          .is("deleted_at", null)
          .order("created_at", { ascending: true })
          .limit(250),
      ]);
      const peers = (rawPeers ?? []) as PeerRow[];
      const peerIds = peers.map((row) => row.user_id);
      const { data: rawPeerProfiles } = peerIds.length
        ? await supabase
            .from("profiles")
            .select("id,display_name,headline,building,offering,seeking")
            .in("id", peerIds)
        : { data: [] };
      const peerProfiles = (rawPeerProfiles ?? []) as ProfileRow[];
      const messageRows = (rawMessages ?? []) as MessageRow[];
      const liveConversations: Conversation[] = peers
        .map((peer) => {
          const profile = peerProfiles.find((item) => item.id === peer.user_id);
          if (!profile) return null;
          const person = mappedPeople.find(
            (item) => item.id === profile.id,
          ) ?? {
            id: profile.id,
            name: profile.display_name,
            initials: profile.display_name
              .split(/\s+/)
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase(),
            role: profile.headline,
            building: profile.building,
            offer: profile.offering,
            need: profile.seeking,
            why: "You share this event room.",
            tags: [],
            active: false,
            lastActive: "",
            score: 50,
          };
          const messages = messageRows
            .filter(
              (message) => message.conversation_id === peer.conversation_id,
            )
            .map((message) => ({
              id: message.id,
              senderId:
                message.sender_id === session.userId
                  ? "you"
                  : message.sender_id,
              body: message.body,
              createdAt: new Date(message.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            }));
          const last = messages.at(-1);
          return {
            id: peer.conversation_id as string,
            person,
            preview: last?.body ?? "Start a conversation",
            time: last ? "Now" : "",
            unread: 0,
            messages,
          };
        })
        .filter((item): item is Conversation => item !== null);
      if (active) setItems(liveConversations);
    })().catch((error) => {
      console.error("Could not load live event", error);
      if (active) setRoomPhase("error");
    });
    return () => {
      active = false;
    };
  }, [session.mode, session.userId]);

  const unread = items.reduce((total, item) => total + item.unread, 0);
  const changeAvailability = async (available: boolean) => {
    setOwnAvailable(available);
    const supabase = getBrowserSupabase();
    if (!supabase || !eventId || !session.userId) return;
    const { error } = await supabase
      .from("event_members")
      .update({
        is_available: available,
        last_seen_at: new Date().toISOString(),
      })
      .eq("event_id", eventId)
      .eq("user_id", session.userId);
    if (error) {
      setOwnAvailable(!available);
      console.error("Could not update availability", error);
    }
  };
  const openConversation = useCallback(
    async (person: Person) => {
      const existing = items.find((item) => item.person.id === person.id);
      let id = existing?.id ?? `c-${person.id}`;
      const supabase = getBrowserSupabase();
      if (!existing && supabase && eventId) {
        const { data, error } = await supabase.rpc(
          "get_or_create_direct_conversation",
          { target_event: eventId, other_user: person.id },
        );
        if (error) throw error;
        id = data as string;
      }
      if (!existing)
        setItems((current) => [
          ...current,
          {
            id,
            person,
            preview: "Start a conversation",
            time: "",
            unread: 0,
            messages: [],
          },
        ]);
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, unread: 0 } : item)),
      );
      setSelectedConversation(id);
      setTab("messages");
    },
    [eventId, items],
  );
  const selectConversation = (id: string) => {
    setSelectedConversation(id);
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, unread: 0 } : item)),
    );
  };
  const receiveMessage = useCallback(
    (message: ChatMessage) => {
      if (!selectedConversation) return;
      const normalized = {
        ...message,
        senderId:
          message.senderId === session.userId ? "you" : message.senderId,
      };
      setItems((current) =>
        current.map((item) =>
          item.id === selectedConversation &&
          !item.messages.some((existing) => existing.id === normalized.id)
            ? {
                ...item,
                preview: normalized.body,
                time: "Now",
                messages: [...item.messages, normalized],
              }
            : item,
        ),
      );
    },
    [selectedConversation, session.userId],
  );
  useRealtimeMessages(selectedConversation, receiveMessage);
  const sendMessage = async (body: string) => {
    if (!selectedConversation) return;
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      senderId: "you",
      body,
      createdAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setItems((current) =>
      current.map((item) =>
        item.id === selectedConversation
          ? {
              ...item,
              preview: body,
              time: "Now",
              messages: [...item.messages, message],
            }
          : item,
      ),
    );
    const supabase = getBrowserSupabase();
    if (supabase && session.userId)
      await supabase.from("messages").insert({
        id: message.id,
        conversation_id: selectedConversation,
        sender_id: session.userId,
        body,
      });
  };

  if (!session.ready)
    return (
      <div className="boot-screen">
        <BrandMark size={52} />
        <span>Finding your room…</span>
      </div>
    );
  return (
    <div className="product-shell">
      <Header
        mode={session.mode}
        eventName={eventName}
        activeCount={activeCount}
      />
      <main className="product-main">
        {tab === "for-you" && (
          <ForYou
            peopleData={peopleData}
            onMessage={(person) => void openConversation(person)}
            onSeeEveryone={() => setTab("people")}
            eventCode={eventCode}
            roomPhase={roomPhase}
          />
        )}{" "}
        {tab === "people" && (
          <PeopleScreen
            peopleData={peopleData}
            onMessage={(person) => void openConversation(person)}
          />
        )}{" "}
        {tab === "messages" && (
          <MessagesScreen
            conversations={items}
            selectedId={selectedConversation}
            onSelect={selectConversation}
            onSend={sendMessage}
            onBack={() => setSelectedConversation(null)}
          />
        )}{" "}
        {tab === "you" && (
          <YouScreen
            mode={session.mode}
            isAnonymous={session.isAnonymous}
            profile={ownProfile}
            available={ownAvailable}
            onAvailabilityChange={(available) =>
              void changeAvailability(available)
            }
          />
        )}
      </main>
      <AppNavigation
        active={tab}
        onChange={(id) => {
          setTab(id);
          if (id !== "messages") setSelectedConversation(null);
        }}
        unread={unread}
      />
    </div>
  );
}
