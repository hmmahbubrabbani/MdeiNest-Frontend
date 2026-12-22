"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Send } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { Doctor } from "@/types/medinest";
import { AuthGuard } from "@/components/auth/auth-guard";

interface TriageMessage {
  role: "user" | "assistant";
  text: string;
  department?: string;
  specialists?: Doctor[];
}

export default function AiAssistantPage() {
  return (
    <AuthGuard>
      <AiAssistantContent />
    </AuthGuard>
  );
}

function AiAssistantContent() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TriageMessage[]>([
    {
      role: "assistant",
      text: "Describe your symptoms or health question. I will suggest a relevant MediNest department and matching verified specialists. This is not emergency medical advice.",
    },
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const prompt = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setLoading(true);

    try {
      const res = await apiFetch<{
        guidance: string;
        department: string;
        specialists: Doctor[];
      }>("/ai/triage", {
        method: "POST",
        body: JSON.stringify({ prompt }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.guidance,
          department: res.department,
          specialists: res.specialists ?? [],
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI assistant unavailable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="rounded-2xl border bg-amber-500/10 border-amber-500/30 p-4 text-xs">
        <strong>Medical Safety Notice:</strong> MediNest AI Health Assistant provides educational triage guidance only and does not diagnose or replace a licensed physician. For chest pain, severe bleeding, or breathing distress, seek emergency care immediately.
      </div>

      <div className="rounded-2xl border p-5 space-y-4 min-h-[420px]">
        {messages.map((m, idx) => (
          <div key={idx} className={`space-y-2 ${m.role === "user" ? "text-right" : ""}`}>
            <div
              className={`inline-block max-w-2xl rounded-2xl px-4 py-3 text-sm text-left ${
                m.role === "user" ? "bg-teal-600 text-white" : "bg-muted"
              }`}
            >
              {m.role === "assistant" && (
                <span className="inline-flex items-center gap-1 font-semibold text-xs text-teal-700 dark:text-teal-300 mb-1">
                  <Bot className="h-3.5 w-3.5" /> {m.department ? `Suggested: ${m.department}` : "MediNest AI"}
                </span>
              )}
              <p className="whitespace-pre-line">{m.text}</p>
            </div>

            {m.specialists && m.specialists.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 pt-1">
                {m.specialists.map((doc) => (
                  <Link key={doc._id} href={`/doctors/${doc._id}`} className="rounded-xl border p-3 text-left hover:border-teal-600">
                    <p className="font-semibold text-sm">{doc.name}</p>
                    <p className="text-xs text-muted-foreground">{doc.department} • {doc.city} • ৳{doc.fee}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={sendMessage} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g., Recurring headaches and dizziness for 3 days..."
          className="flex-1 rounded-xl border px-4 py-3 text-sm"
        />
        <button disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-medium text-white">
          <Send className="h-4 w-4" /> {loading ? "Thinking..." : "Send"}
        </button>
      </form>
    </div>
  );
}