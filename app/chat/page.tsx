
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/supabase";

type ChatMessage = {
  id: string;
  room_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export default function ChatPage() {
  const router = useRouter();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userId, setUserId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [strangerTyping, setStrangerTyping] = useState(false);

  const channelRef = useRef<any>(null);
  const startedRef = useRef(false);
  const busyRef = useRef(false);
  const userIdRef = useRef("");
  const roomIdRef = useRef("");
  const accessTokenRef = useRef("");

  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const strangerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connectToRoom = useCallback(async (id: string) => {
    if (!supabase) return;

    setRoomId(id);
    roomIdRef.current = id;
    setMessages([]);
    setStrangerTyping(false);

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (strangerTypingTimerRef.current) {
      clearTimeout(strangerTypingTimerRef.current);
      strangerTypingTimerRef.current = null;
    }

    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase
      .channel("chat-" + id, {
        config: {
          presence: {
            key: userIdRef.current,
          },
        },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${id}`,
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;

          setMessages((previous) => {
            if (previous.some((item) => item.id === newMessage.id)) {
              return previous;
            }
            return [...previous, newMessage];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_rooms",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          const updated = payload.new as { status: string };

          setStatus(updated.status === "active" ? "active" : "closed");

          if (updated.status !== "active") {
            setStrangerTyping(false);
            roomIdRef.current = "";
            setRoomId("");
          }
        }
      )
      .on(
        "broadcast",
        { event: "typing" },
        ({ payload }) => {
          if (payload.sender_id === userIdRef.current) return;

          setStrangerTyping(Boolean(payload.is_typing));

          if (strangerTypingTimerRef.current) {
            clearTimeout(strangerTypingTimerRef.current);
            strangerTypingTimerRef.current = null;
          }

          if (payload.is_typing) {
            strangerTypingTimerRef.current = setTimeout(() => {
              setStrangerTyping(false);
            }, 2500);
          }
        }
      )
      .on(
        "presence",
        { event: "leave" },
        ({ key }) => {
          if (key === userIdRef.current) return;

          setStatus("closed");
          setStrangerTyping(false);
          setMessage("");
          roomIdRef.current = "";
          setRoomId("");

          if (strangerTypingTimerRef.current) {
            clearTimeout(strangerTypingTimerRef.current);
            strangerTypingTimerRef.current = null;
          }

          if (supabase) {
            void supabase.rpc("leave_random_chat", {
              target_room_id: id,
            });
          }
        }
      )
      .subscribe(async (subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          await channel.track({
            user_id: userIdRef.current,
          });
        }
      });

    channelRef.current = channel;

    const { data, error: fetchError } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("room_id", id)
      .order("created_at", { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setMessages((previous) => {
      const combined = [...previous, ...(data || [])] as ChatMessage[];

      return Array.from(
        new Map(combined.map((item) => [item.id, item])).values()
      ).sort(
        (a, b) =>
          new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime()
      );
    });
  }, []);

  const findStranger = useCallback(async () => {
    if (!supabase || busyRef.current) return;

    busyRef.current = true;
    setError("");
    setStatus("waiting");
    setMessages([]);
    setRoomId("");
    roomIdRef.current = "";
    setStrangerTyping(false);

    try {
      const { data, error: matchError } = await supabase.rpc(
        "join_random_chat"
      );

      if (matchError) throw matchError;

      const room = Array.isArray(data) ? data[0] : data;

      if (!room?.room_id) {
        throw new Error("Could not find a chat room. Please try again.");
      }

      await connectToRoom(room.room_id);
      setStatus(room.room_status);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      busyRef.current = false;
    }
  }, [connectToRoom]);

  useEffect(() => {
    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        accessTokenRef.current = session?.access_token ?? "";
      }
    );

    const handlePageHide = () => {
      const currentRoomId = roomIdRef.current;
      const token = accessTokenRef.current;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!currentRoomId || !token || !supabaseUrl || !apiKey) return;

      void fetch(
        `${supabaseUrl}/rest/v1/rpc/leave_random_chat`,
        {
          method: "POST",
          headers: {
            apikey: apiKey,
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            target_room_id: currentRoomId,
          }),
          keepalive: true,
        }
      ).catch(() => {});
    };

    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;

    async function start() {
      if (!supabase) {
        setStatus("error");
        setError("Supabase configuration is missing.");
        return;
      }

      try {
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        let user = sessionData.session?.user;
        accessTokenRef.current = sessionData.session?.access_token ?? "";

        if (!user) {
          const { data, error: authError } =
            await supabase.auth.signInAnonymously();

          if (authError) throw authError;

          user = data.user ?? undefined;
          accessTokenRef.current = data.session?.access_token ?? "";
        }

        if (!user) throw new Error("Anonymous login failed.");

        if (cancelled) return;

        setUserId(user.id);
        userIdRef.current = user.id;

        await findStranger();
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setError(
            err instanceof Error ? err.message : "Connection failed."
          );
        }
      }
    }

    void start();

    return () => {
      cancelled = true;

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      if (strangerTypingTimerRef.current) {
        clearTimeout(strangerTypingTimerRef.current);
      }

      if (channelRef.current && supabase) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [findStranger]);

  function sendTypingStatus(isTyping: boolean) {
    const channel = channelRef.current;

    if (!channel || !userIdRef.current) return;

    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: {
        sender_id: userIdRef.current,
        is_typing: isTyping,
      },
    });

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (isTyping) {
      typingTimerRef.current = setTimeout(() => {
        void channel.send({
          type: "broadcast",
          event: "typing",
          payload: {
            sender_id: userIdRef.current,
            is_typing: false,
          },
        });

        typingTimerRef.current = null;
      }, 2500);
    }
  }

  async function sendMessage() {
    const clean = message.trim();

    if (
      !supabase ||
      !clean ||
      !roomId ||
      !userId ||
      status !== "active"
    ) {
      return;
    }

    setError("");
    sendTypingStatus(false);

    const { error: sendError } = await supabase
      .from("chat_messages")
      .insert({
        room_id: roomId,
        sender_id: userId,
        body: clean,
      });

    if (sendError) {
      setError(sendError.message);
      return;
    }

    setMessage("");
  }

  async function leaveChat() {
    if (!supabase || !roomId || status === "closed") return false;

    sendTypingStatus(false);
    setStrangerTyping(false);

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (strangerTypingTimerRef.current) {
      clearTimeout(strangerTypingTimerRef.current);
      strangerTypingTimerRef.current = null;
    }

    setError("");

    const { error: leaveError } = await supabase.rpc(
      "leave_random_chat",
      { target_room_id: roomId }
    );

    if (leaveError) {
      setError(leaveError.message);
      return false;
    }

    roomIdRef.current = "";
    setRoomId("");
    setStatus("closed");

    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    return true;
  }

  async function nextStranger() {
    if (roomId && status !== "closed") {
      const left = await leaveChat();
      if (!left) return;
    }

    await findStranger();
  }

  async function goHome() {
    if (roomId && status !== "closed") {
      const left = await leaveChat();
      if (!left) return;
    }

    router.push("/");
  }

  return (
    <main className="chat-shell">
      <header className="chat-top">
        <Link
          href="/"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            void goHome();
          }}
        >
          hello<span>stranger</span>
        </Link>

        <span className="online">
          ●{" "}
          {status === "active"
            ? "Connected"
            : status === "waiting"
              ? "Finding stranger..."
              : status === "closed"
                ? "Chat ended"
                : status === "connecting"
                  ? "Connecting..."
                  : "Offline"}
        </span>
      </header>

      <section className="chat-panel">
        <div className="chat-heading">
          <div>
            <p className="eyebrow">YOUR CONVERSATION</p>
            <h1>
              {status === "active"
                ? "A new connection."
                : status === "waiting"
                  ? "Finding someone..."
                  : status === "closed"
                    ? "Conversation ended."
                    : status === "error"
                      ? "Connection issue."
                      : "Getting things ready..."}
            </h1>
          </div>

          <button
            className="leave"
            onClick={() => void goHome()}
          >
            Home
          </button>
        </div>

        <div className="messages">
          <div className="system-message">
            {status === "active"
              ? "You're connected with a stranger. Say hello!"
              : status === "waiting"
                ? "Waiting for another stranger to join..."
                : status === "closed"
                  ? "This conversation has ended. Find someone new!"
                  : status === "error"
                    ? error
                    : "Connecting securely..."}
          </div>

          {messages.map((item) => (
            <div
              className={
                item.sender_id === userId
                  ? "my-message"
                  : "stranger-message"
              }
              key={item.id}
            >
              {item.body}
            </div>
          ))}

          {strangerTyping && status === "active" && (
            <div className="system-message">
              Stranger is typing...
            </div>
          )}
        </div>

        {error && status !== "error" && (
          <p className="safety">{error}</p>
        )}

        {status === "active" ? (
          <>
            <div className="composer">
              <input
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  sendTypingStatus(e.target.value.trim().length > 0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void sendMessage();
                }}
                placeholder="Write something kind..."
                maxLength={1000}
              />

              <button onClick={() => void sendMessage()}>
                Send ↗
              </button>
            </div>

            <button
              className="next-stranger"
              onDoubleClick={() => void nextStranger()}
            >
              Next Stranger
            </button>
          </>
        ) : (
          <button
            onClick={() => void nextStranger()}
            disabled={status === "waiting" || status === "connecting"}
          >
            {status === "waiting" || status === "connecting"
              ? "Please wait..."
              : "Find a Stranger →"}
          </button>
        )}

        <p className="safety">
          Never share passwords or personal details.
        </p>
      </section>
    </main>
  );
}
