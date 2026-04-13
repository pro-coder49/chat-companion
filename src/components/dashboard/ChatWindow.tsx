import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMessages, Message } from "@/hooks/useMessages";
import { useConversations, Conversation } from "@/hooks/useConversations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Send, Bot, UserRound, Phone, MoreHorizontal, Smile, Paperclip, ChevronLeft, Info, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";
import ContactProfile from "./ContactProfile";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const WEBHOOK_URL = "https://n8n.srv1279436.hstgr.cloud/webhook/0fbf23b3-af92-478d-8669-7655e7d99cbb";

interface Props {
  conversation: Conversation;
  onUpdate: () => void;
  onBack?: () => void;
  onDelete: (sessionId: string) => Promise<void>;
}

export default function ChatWindow({ conversation, onUpdate, onBack, onDelete }: Props) {
  const { messages, loading, loadingMore, hasMore, loadMore } = useMessages(conversation.session_id);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevScrollHeightRef = useRef<number>(0);
  const isFetchingOlderRef = useRef(false);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // Manage scroll position mathematically to prevent jank when unshifting items
  useEffect(() => {
    if (!scrollRef.current) return;
    
    if (isFetchingOlderRef.current) {
      // Adjust scroll anchor carefully when older messages finish rendering
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight - prevScrollHeightRef.current;
      isFetchingOlderRef.current = false;
    } else if (shouldAutoScroll) {
      // Snap to bottom for initial load or active chatting
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    
    // Check if we hit the absolute top
    if (target.scrollTop === 0 && hasMore && !loading && !loadingMore) {
      prevScrollHeightRef.current = target.scrollHeight;
      isFetchingOlderRef.current = true;
      loadMore();
    }

    // Determine if we should snap to bottom when new messages arrive
    const isNearBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 100;
    setShouldAutoScroll(isNearBottom);
  };

  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    
    const msg = text.trim();
    setText("");
    setSending(true);

    try {
      // 1. Trigger the Webhook
      await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: conversation.session_id,
          phone: conversation.session_id,
          message: msg,
        }),
      });

      // 2. Insert into Supabase (Optimistic UI handled by real-time)
      const { error } = await supabase.from("messages").insert({
        session_id: conversation.session_id,
        sender: "human",
        message: msg,
        status: "sent",
      });

      if (error) throw error;
      
    } catch (e) {
      console.error("Failed to send message:", e);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const toggleMode = async () => {
    const newMode = conversation.mode === "AI" ? "HUMAN" : "AI";
    try {
      const { error } = await supabase
        .from("conversations")
        .update({ mode: newMode })
        .eq("id", conversation.id);
      
      if (error) throw error;
      toast.success(`Switched to ${newMode} mode`);
    } catch (e) {
      console.error("Failed to toggle mode:", e);
      toast.error("Failed to update mode");
    }
  };

  const handleDelete = async () => {
    await onDelete(conversation.session_id);
    if (onBack) onBack(); // Close the window on mobile/desktop
  };

  return (
    <div className="flex flex-col h-full bg-[#efeae2]">
      {/* WhatsApp Header */}
      <div className="flex items-center justify-between px-2 md:px-4 py-2 bg-[#f0f2f5] border-l border-border/40 z-10 shadow-sm flex-shrink-0">
        <div className="flex items-center gap-2 md:gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="md:hidden h-8 w-8 text-[#54656f] hover:bg-black/5 rounded-full"
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>
          )}
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-border/40 overflow-hidden flex-shrink-0">
            {conversation.mode === "AI" ? (
              <Bot className="w-6 h-6 text-primary" />
            ) : (
              <UserRound className="w-6 h-6 text-orange-500" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-[#111b21] truncate">{conversation.session_id}</h3>
            <p className="text-[11px] text-[#667781] flex items-center gap-1 truncate">
              <span className={cn("inline-block w-2 h-2 rounded-full flex-shrink-0", conversation.mode === "AI" ? "bg-green-500" : "bg-orange-400")} />
              {conversation.mode === "AI" ? "AI Automation" : "Human Agent"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center bg-white/50 px-3 py-1 rounded-full border border-border/40 gap-3">
            <div className="flex items-center gap-2">
              <Bot className={cn("w-3.5 h-3.5", conversation.mode === "AI" ? "text-primary" : "text-muted-foreground")} />
              <Switch
                checked={conversation.mode === "HUMAN"}
                onCheckedChange={toggleMode}
                className="scale-75 data-[state=checked]:bg-orange-500"
              />
              <UserRound className={cn("w-3.5 h-3.5", conversation.mode === "HUMAN" ? "text-orange-500" : "text-muted-foreground")} />
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowProfile(!showProfile)}
              className={cn(
                "h-9 w-9 text-[#54656f] hover:bg-black/5 rounded-full transition-colors",
                showProfile && "bg-black/5 text-[#00a884]"
              )}
              title="Contact details"
            >
              <Info className="w-5 h-5" />
            </Button>
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="text-[#54656f] p-1.5 hover:bg-black/5 rounded-full outline-none hover:text-red-500 transition-colors"
              title="Delete chat"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the chat with <strong>{conversation.session_id}</strong> and all associated messages. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete Chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Message Area */}
          <div 
            ref={scrollRef} 
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-thin relative"
            style={{ 
              backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
              backgroundSize: '400px',
              backgroundRepeat: 'repeat',
              backgroundBlendMode: 'overlay'
            }}
          >
        <div className="bg-[#fef3c7] text-[#54656f] text-[11px] py-1 px-3 rounded-md mx-auto w-fit mb-4 text-center border border-[#fde68a] shadow-sm">
          Messages are end-to-end encrypted. No one outside of this chat can read them.
        </div>

        {loadingMore && (
          <div className="flex justify-center py-2 animate-fade-in">
            <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[11px] text-[#667781] border border-border/40 shadow-sm flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-[#00a884] border-t-transparent rounded-full animate-spin" />
              Loading older messages...
            </div>
          </div>
        )}

        {loading && !loadingMore && (
          <div className="flex justify-center py-4">
            <div className="bg-white/80 backdrop-blur-sm px-4 py-1.5 rounded-full text-xs text-muted-foreground border border-border/40">
              Loading conversation history...
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
      </div>

          {/* Input Area */}
          <div className={cn(
            "px-4 py-3 bg-[#f0f2f5] flex items-center gap-3 transition-opacity duration-300",
            conversation.mode === "AI" && "opacity-60 pointer-events-none"
          )}>
            <button className="text-[#54656f] p-1 hover:bg-black/5 rounded-full flex-shrink-0">
              <Smile className="w-6 h-6" />
            </button>
            <button className="text-[#54656f] p-1 hover:bg-black/5 rounded-full flex-shrink-0">
              <Paperclip className="w-6 h-6" />
            </button>
            
            <form
              className="flex-1 flex gap-2"
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            >
              <Input
                placeholder={conversation.mode === "AI" ? "Switch to Human mode to reply" : "Type a message"}
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={conversation.mode === "AI"}
                className="flex-1 h-10 bg-white border-none rounded-lg text-sm shadow-sm focus-visible:ring-0 placeholder:text-[#667781]"
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={!text.trim() || sending || conversation.mode === "AI"} 
                className={cn(
                  "h-10 w-10 rounded-full transition-all duration-200 shadow-md",
                  text.trim() && conversation.mode === "HUMAN" ? "bg-[#00a884] hover:bg-[#008f72] text-white" : "bg-[#54656f]/10 text-[#54656f]"
                )}
              >
                <Send className="w-5 h-5 ml-0.5" />
              </Button>
            </form>
          </div>
        </div>

        {/* Profile Sidebar */}
        {showProfile && (
          <ContactProfile 
            conversation={conversation} 
            onClose={() => setShowProfile(false)} 
          />
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.sender === "user";
  const isAI = message.sender === "ai";
  
  return (
    <div className={cn("flex w-full mb-1", isUser ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "max-w-[85%] px-2.5 py-1.5 rounded-lg text-sm shadow-sm relative",
          isUser
            ? "bg-white text-[#111b21] rounded-tl-none border border-black/5"
            : isAI
              ? "bg-[#d9fdd3] text-[#111b21] rounded-tr-none border border-black/5"
              : "bg-[#dcf8c6] text-[#111b21] rounded-tr-none border border-black/5"
        )}
      >
        {!isUser && (
          <span className={cn(
            "text-[9px] font-bold block mb-0.5 uppercase tracking-wider",
            isAI ? "text-primary" : "text-orange-600"
          )}>
            {isAI ? "🤖 AI Assistant" : "👤 Support Agent"}
          </span>
        )}
        <div className="pr-12 whitespace-pre-wrap leading-tight text-[13.5px]">
          {message.message}
        </div>
        <div className="absolute right-1.5 bottom-1 flex items-center gap-1">
          <span className="text-[10px] text-[#667781]">
            {format(new Date(message.created_at), "HH:mm")}
          </span>
          {!isUser && (
            <svg viewBox="0 0 16 11" width="16" height="11" className="fill-[#53bdeb]">
              <path d="M11.053 1.514L5.342 7.225l-2.457-2.457-.866.866 3.323 3.323 6.577-6.577-.866-.866zM14.51 1.514l-6.577 6.577-.506-.506-.866.866.974.974 6.975-6.975-.866-.866z" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
