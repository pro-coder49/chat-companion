import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type Conversation = {
  id: string;
  session_id: string;
  mode: "AI" | "HUMAN";
  created_at: string;
  updated_at: string;
  metadata?: Record<string, any>;
  last_message?: string;
  last_message_time?: string;
  last_message_sender?: "user" | "ai" | "human";
};

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = async () => {
    try {
      // Fetch conversations and their latest message in ONE API call (N+1 Query Fix)
      const { data: convos, error: convError } = await supabase
        .from("conversations")
        .select(`
          *,
          messages (
            message,
            created_at,
            sender
          )
        `)
        .order("updated_at", { ascending: false })
        .order("created_at", { foreignTable: "messages", ascending: false })
        .limit(1, { foreignTable: "messages" })
        .limit(200); // Soft limit for performance

      if (convError) throw convError;

      if (convos) {
        // Enriched conversations with last message data
        const enriched: Conversation[] = convos.map((c: any) => {
          const lastMsg = c.messages && c.messages.length > 0 ? c.messages[0] : null;
          return {
            ...c,
            last_message: lastMsg?.message || null,
            last_message_time: lastMsg?.created_at || c.updated_at,
            last_message_sender: lastMsg?.sender || null,
          } as Conversation;
        });

        // Sort explicitly by the aggregated last_message_time descending
        enriched.sort((a, b) => {
          const timeA = new Date(a.last_message_time || a.updated_at).getTime();
          const timeB = new Date(b.last_message_time || b.updated_at).getTime();
          return timeB - timeA;
        });
        
        setConversations(enriched);
      }
    } catch (err) {
      console.error("Error fetching conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  const deleteConversation = async (sessionId: string) => {
    try {
      // 1. Delete from n8n history if table exists (handled gracefully by Supabase)
      const { error: n8nError } = await supabase
        .from("n8n_chat_histories" as any)
        .delete()
        .eq("session_id", sessionId);
        
      if (n8nError && n8nError.code !== '42P01') { 
        // 42P01 is "undefined_table", which we can ignore if they don't use this table
        console.warn("n8n history delete warning:", n8nError);
      }

      // 2. Delete from conversations (cascades to messages)
      const { data, error } = await supabase
        .from("conversations")
        .delete()
        .eq("session_id", sessionId)
        .select();

      if (error) throw error;
      
      // If RLS blocks the delete, Supabase won't throw an error, but data will be empty.
      if (!data || data.length === 0) {
        throw new Error("❌ Chat not deleted. Please go to CRM Settings, copy the Database Initialization SQL, and run it in your Supabase SQL Editor. This enables the required Delete permissions.");
      }

      toast.success("Conversation and n8n history deleted safely!");
      fetchConversations();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete conversation");
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConversations();

    // Subscribe to conversation changes
    const convoChannel = supabase
      .channel("conversations-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        (payload) => {
          console.log("Conversation update", payload);
          if (payload.eventType === "INSERT") {
            // Only fetch for new conversations to get joined message data if needed
            fetchConversations();
          } else if (payload.eventType === "DELETE") {
            setConversations((prev) => prev.filter((c) => c.id !== payload.old.id));
          } else if (payload.eventType === "UPDATE") {
            setConversations((prev) => 
               prev.map((c) => (c.id === payload.new.id ? { ...c, ...payload.new } : c))
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const newMsg = payload.new;
          setConversations((prev) => {
            const index = prev.findIndex((c) => c.session_id === newMsg.session_id);
            if (index === -1) return prev; // New convo handles itself

            const updatedConvo = {
              ...prev[index],
              last_message: newMsg.message,
              last_message_time: newMsg.created_at,
              last_message_sender: newMsg.sender,
            };

            // Remove it from array and prepend it to the top
            const filtered = prev.filter((c) => c.session_id !== newMsg.session_id);
            return [updatedConvo, ...filtered];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(convoChannel);
    };
  }, []);

  return { 
    conversations, 
    loading, 
    refetch: fetchConversations,
    deleteConversation 
  };
}
