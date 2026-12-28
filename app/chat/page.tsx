"use client";

import { useState } from "react";
import Link from "next/link";

export default function ChatPage() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<string[]>([]);

  function sendMessage() {
    const clean = message.trim();
    if (!clean) return;
    setMessages((items) => [...items, clean]);
    setMessage("");
  }

  return (
    <main className="chat-shell">
      <header className="chat-top">
        <Link href="/" className="brand">
          hello<span>stranger</span>
        </Link>
        <span className="online">● Demo chat</span>
      </header>

      <section className="chat-panel">
        <div className="chat-heading">
          <div>
            <p className="eyebrow">YOUR CONVERSATION</p>
            <h1>A new connection.</h1>
          </div>
          <Link href="/" className="leave">Leave chat</Link>
        </div>

        <div className="messages">
          <div className="system-message">
            Welcome! This is a demo. Live stranger matching is not connected yet.
          </div>

          {messages.map((item, index) => (
            <div className="my-message" key={index}>
              {item}
            </div>
          ))}
        </div>

        <div className="composer">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            placeholder="Write something kind..."
            maxLength={1000}
          />
          <button onClick={sendMessage}>Send ↗</button>
        </div>

        <p className="safety">
          Never share passwords or personal details.
        </p>
      </section>
    </main>
  );
}
