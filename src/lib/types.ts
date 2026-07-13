export type Person = {
  id: string;
  name: string;
  initials: string;
  role: string;
  building: string;
  offer: string;
  need: string;
  why: string;
  tags: string[];
  active: boolean;
  distance?: string;
  lastActive: string;
  score: number;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  person: Person;
  preview: string;
  time: string;
  unread: number;
  messages: ChatMessage[];
};

export type TabId = "for-you" | "people" | "room" | "messages" | "you";
