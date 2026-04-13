import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Message = {
  id: string;
  session_id: string;
  sender: "user" | "ai" | "human";
  message: string;
  status: "sent" | "received";
  created_at: string;
};

export function useMessages(sessionId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 50;

  // We keep a ref to the oldest message to avoid making fetchMessages dependent on the messages array
  const oldestMessageRef = useRef<Message | null>(null);

  useEffect(() => {
    oldestMessageRef.current = messages.length > 0 ? messages[0] : null;
  }, [messages]);

  const fetchMessages = async (loadOlder = false) => {
    if (!sessionId) { 
      setMessages([]); 
      setHasMore(true); 
      return; 
    }
    
    if (loadOlder) {
      if (!hasMore || loadingMore) return;
      setLoadingMore(true);
    } else {
      setLoading(true);
      setHasMore(true);
    }

    try {
      let query = supabase
        .from("messages" as any)
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false }) // Fetch newest first
        .limit(PAGE_SIZE);

      if (loadOlder && oldestMessageRef.current) {
        query = query.lt("created_at", oldestMessageRef.current.created_at);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (data) {
        if (data.length < PAGE_SIZE) setHasMore(false);
        
        // Reverse to make it chronological (oldest top, newest bottom)
        const chronological = (data as unknown as Message[]).reverse();

        setMessages(prev => loadOlder ? [...chronological, ...prev] : chronological);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      if (loadOlder) setLoadingMore(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(false);

    if (!sessionId) return;

    const channel = supabase
      .channel(`chat:${sessionId}`)
      .on(
        "postgres_changes",
        { 
          event: "INSERT", 
          schema: "public", 
          table: "messages", 
          filter: `session_id=eq.${sessionId}` 
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((current) => {
            if (current.some(m => m.id === newMsg.id)) return current;
            return [...current, newMsg];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          const updatedMsg = payload.new as Message;
          setMessages((current) => 
            current.map(m => m.id === updatedMsg.id ? updatedMsg : m)
          );
        }
      )
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") {
          console.warn("Realtime subscription failed:", status);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]); // Important: doesn't depend on fetchMessages

  return { messages, loading, loadingMore, hasMore, loadMore: () => fetchMessages(true), refetch: () => fetchMessages(false) };
}
