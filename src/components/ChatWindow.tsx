"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { sendMessageAction } from "@/app/actions/messages";

type Msg = { id: string; body: string; senderId: string; createdAt: string };

export function ChatWindow({ conversationId, initial, me }: { conversationId: string; initial: Msg[]; me: string }) {
  const [messages, setMessages] = useState(initial);
  const [state, action, pending] = useActionState(sendMessageAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/messages?c=${encodeURIComponent(conversationId)}`, { cache: "no-store" });
    if (res.ok) setMessages((await res.json()).messages);
  }, [conversationId]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 4000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (state && !state.error) {
      formRef.current?.reset();
      refresh();
    }
  }, [state, refresh]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="card flex h-[70vh] flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {messages.length === 0 && <p className="text-center text-sm text-stone-400">Say hello 👋</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === me ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[80%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${m.senderId === me ? "bg-brand-600 text-white" : "bg-stone-100"}`}>
              {m.body}
              <span className={`mt-1 block text-[10px] ${m.senderId === me ? "text-brand-100" : "text-stone-400"}`}>
                {new Date(m.createdAt).toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {state?.error && <p className="px-4 text-xs text-red-600">{state.error}</p>}
      {state?.ok && <p className="px-4 text-xs text-amber-700">{state.ok}</p>}
      <form ref={formRef} action={action} className="flex gap-2 border-t border-stone-200 p-3">
        <input type="hidden" name="conversationId" value={conversationId} />
        <textarea
          name="body"
          rows={1}
          maxLength={2000}
          required
          placeholder="Type a message…"
          className="input resize-none"
          aria-label="Message"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button className="btn-primary" disabled={pending}>Send</button>
      </form>
      <p className="px-3 pb-2 text-[11px] text-stone-400">🔒 For your safety, keep payments on LankaGigs. Phone numbers and emails are hidden automatically.</p>
    </div>
  );
}
