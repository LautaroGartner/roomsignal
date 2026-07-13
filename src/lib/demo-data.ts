import type { Conversation, Person } from "./types";

export const currentUser = {
  id: "you",
  name: "Lautaro",
  initials: "LG",
  role: "Full-stack developer",
  building: "AI workflow tools",
  offer: "React, Rails and rapid prototyping",
  need: "Product design and honest feedback",
};

export const people: Person[] = [
  { id: "sofia", name: "Sofía Ríos", initials: "SR", role: "Product Designer", building: "Onboarding tools for SaaS", offer: "UX and visual systems", need: "A technical collaborator", why: "You need product design. She wants a technical collaborator.", tags: ["Product design", "SaaS", "Developer tools"], active: true, distance: "Near the coffee bar", lastActive: "2m ago", score: 94 },
  { id: "martin", name: "Martín Ruiz", initials: "MR", role: "Rails Developer", building: "Open-source tools in Rails", offer: "Rails and backend architecture", need: "Design feedback and collaborators", why: "You both build with Rails and want to contribute to open source.", tags: ["Rails", "Open source", "Backend"], active: true, lastActive: "5m ago", score: 88 },
  { id: "laura", name: "Laura Almirón", initials: "LA", role: "Founder", building: "An AI workflow product", offer: "Product strategy and go-to-market", need: "Technical product feedback", why: "You are solving adjacent AI workflow problems from different angles.", tags: ["AI", "Founder", "Strategy"], active: true, lastActive: "8m ago", score: 82 },
  { id: "juan", name: "Juan Pérez", initials: "JP", role: "Backend Engineer", building: "Data infrastructure for startups", offer: "APIs and system design", need: "UX feedback", why: "His infrastructure work needs the product thinking you care about.", tags: ["Backend", "APIs", "Startups"], active: false, lastActive: "18m ago", score: 75 },
  { id: "valentina", name: "Valentina Costa", initials: "VC", role: "Brand Designer", building: "Identity systems for new products", offer: "Brand and visual design", need: "Technical founder introductions", why: "She can bring clarity to an early product while you can help her prototype.", tags: ["Brand", "Design", "Founders"], active: true, lastActive: "Now", score: 73 },
  { id: "facundo", name: "Facundo Díaz", initials: "FD", role: "Founder", building: "A recruiting platform", offer: "Sales and hiring", need: "Engineering collaborators", why: "He is actively hiring and needs the kind of implementation help you offer.", tags: ["Hiring", "Sales", "Founder"], active: false, lastActive: "32m ago", score: 69 },
];

export const conversations: Conversation[] = [
  { id: "c-sofia", person: people[0], preview: "Want to meet near the coffee bar?", time: "Now", unread: 2, messages: [
    { id: "m1", senderId: "sofia", body: "Hey! I saw your project in the Common Ground room. Love what you’re building.", createdAt: "10:24" },
    { id: "m2", senderId: "you", body: "Thanks Sofía! Appreciate it. Happy to connect.", createdAt: "10:26" },
    { id: "m3", senderId: "sofia", body: "Want to meet near the coffee bar? I have a few ideas to share.", createdAt: "10:27" },
  ] },
  { id: "c-martin", person: people[1], preview: "I’d love to compare Rails notes.", time: "4m", unread: 0, messages: [
    { id: "m4", senderId: "martin", body: "I’d love to compare Rails notes. Are you around after the next talk?", createdAt: "10:18" },
  ] },
  { id: "c-laura", person: people[2], preview: "Thanks for the intro!", time: "12m", unread: 0, messages: [
    { id: "m5", senderId: "laura", body: "Thanks for the intro! Your workflow product sounds interesting.", createdAt: "10:10" },
  ] },
];
