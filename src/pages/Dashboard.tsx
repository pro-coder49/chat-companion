import { useState } from "react";
import { useConversations } from "@/hooks/useConversations";
import ConversationList from "@/components/dashboard/ConversationList";
import ChatWindow from "@/components/dashboard/ChatWindow";
import { MessageSquare } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Dashboard() {
  const { conversations, loading, refetch, deleteConversation } = useConversations();
  const [activeId, setActiveId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const active = conversations.find((c) => c.id === activeId) || null;

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Sidebar / Chat List */}
      <div className={`${isMobile && active ? 'hidden' : 'flex'} w-full md:w-[340px] flex-shrink-0 flex-col h-full border-r border-border`}>
        <ConversationList
          conversations={conversations}
          activeId={activeId}
          onSelect={setActiveId}
        />
      </div>

      {/* Main Chat Area */}
      <div className={`${isMobile && !active ? 'hidden' : 'flex'} flex-1 flex-col h-full overflow-hidden`}>
        {active ? (
          <ChatWindow 
            conversation={active} 
            onUpdate={refetch} 
            onBack={isMobile ? () => setActiveId(null) : undefined}
            onDelete={deleteConversation}
          />
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center h-full text-muted-foreground gap-3 bg-muted/10">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
              <MessageSquare className="w-8 h-8" />
            </div>
            <p className="text-sm font-medium">Select a conversation to start</p>
            <p className="text-xs">Choose from the list on the left</p>
          </div>
        )}
      </div>
    </div>
  );
}
