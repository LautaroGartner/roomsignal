"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import { BrandMark } from "./brand";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const questions = [
  { key: "building", title: "What are you building or interested in?", options: ["AI tools", "SaaS", "Open source", "Developer tools", "Climate", "Fintech"] },
  { key: "offer", title: "What are you good at?", options: ["Product design", "Full-stack", "Rails", "Marketing", "Sales", "Data"] },
  { key: "need", title: "What do you need help with?", options: ["Design help", "Technical collaborator", "Feedback", "Cofounder", "Customers", "Mentorship"] },
  { key: "goal", title: "What would make this event worthwhile?", options: ["Meet collaborators", "Find a role", "Challenge my idea", "Learn something", "Help someone"] },
] as const;

type Answers = { name: string; role: string; building: string[]; offer: string[]; need: string[]; goal: string[] };

export function JoinEvent({ code }: { code: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Answers>({ name: "", role: "", building: [], offer: [], need: [], goal: [] });

  const toggle = (key: keyof Pick<Answers, "building" | "offer" | "need" | "goal">, value: string) => setAnswers(current => ({ ...current, [key]: current[key].includes(value) ? current[key].filter(item => item !== value) : [...current[key], value] }));
  const finish = async () => {
    setSaving(true); setError("");
    localStorage.setItem(`roomsignal-join-${code}`, JSON.stringify(answers));
    const supabase = getBrowserSupabase();
    if (!supabase) { setTimeout(() => router.push("/"), 350); return; }
    try {
      const { data: auth, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      let userId = auth.session?.user.id;
      if (!userId) {
        const { data: anonymous, error: signInError } = await supabase.auth.signInAnonymously();
        if (signInError) throw signInError;
        userId = anonymous.user?.id;
      }
      if (!userId) throw new Error("Could not start your room session. Try again.");
      const { data: event, error: eventError } = await supabase.from("events").select("id").eq("join_code", code).eq("status", "live").single();
      if (eventError || !event) throw new Error("This event room is not available.");
      const { error: profileError } = await supabase.from("profiles").upsert({ id: userId, display_name: answers.name, headline: answers.role, building: answers.building.join(", "), offering: answers.offer.join(", "), seeking: answers.need.join(", "), event_goal: answers.goal.join(", ") });
      if (profileError) throw profileError;
      const { error: memberError } = await supabase.from("event_members").insert({ event_id: event.id, user_id: userId, status: "active" });
      if (memberError?.code === "23505") {
        const { error: rejoinError } = await supabase.from("event_members").update({ status: "active", is_available: true, last_seen_at: new Date().toISOString() }).eq("event_id", event.id).eq("user_id", userId);
        if (rejoinError) throw new Error(rejoinError.message);
      } else if (memberError) {
        throw new Error(memberError.message);
      }
      router.push("/");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not join the room."); setSaving(false); }
  };

  const isReady = step === 0 ? answers.name.trim() && answers.role.trim() : answers[questions[step - 1].key].length > 0;
  return <main className="join-flow"><header><BrandMark/><strong>Room Signal</strong><span>{code}</span></header><div className="join-progress"><i style={{ width: `${((step + 1) / 5) * 100}%` }}/></div><section className="join-content"><button className="join-back" onClick={() => step ? setStep(step - 1) : router.back()}><ChevronLeft/>Back</button>{step === 0 ? <><span className="join-step">Join the room</span><h1>Tell people who they’re meeting.</h1><p>This profile is only visible to participants in this event.</p><label>Name<input autoFocus value={answers.name} onChange={event => setAnswers({ ...answers, name: event.target.value })} placeholder="Your name"/></label><label>What do you do?<input value={answers.role} onChange={event => setAnswers({ ...answers, role: event.target.value })} placeholder="e.g. Full-stack developer"/></label></> : <><span className="join-step">{step} / 4</span><h1>{questions[step - 1].title}</h1><p>Choose everything that fits.</p><div className="join-options">{questions[step - 1].options.map(option => { const key = questions[step - 1].key; const chosen = answers[key].includes(option); return <button key={option} className={chosen ? "chosen" : ""} onClick={() => toggle(key, option)}>{option}<Check/></button>; })}</div></>} {error && <p className="join-error">{error}</p>}<button className="join-continue" disabled={!isReady || saving} onClick={() => step === 4 ? void finish() : setStep(step + 1)}>{saving ? "Joining…" : step === 4 ? "Enter the room" : "Continue"}<ArrowRight/></button><small className="join-privacy">Temporary room · Leave or delete your profile at any time</small></section></main>;
}
