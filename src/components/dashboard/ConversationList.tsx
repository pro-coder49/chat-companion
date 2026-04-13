import { useState } from "react";
import { Conversation } from "@/hooks/useConversations";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Bot, UserRound, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  if (isToday(date)) return format(date, "HH:mm");
  if (isYesterday(date)) return "Yesterday";
  return format(date, "dd/MM/yy");
};

export default function ConversationList({ conversations, activeId, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "AI" | "HUMAN">("all");

  const filtered = conversations.filter((c) => {
    const matchSearch = c.session_id.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || c.mode === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="flex flex-col h-full bg-background relative z-20">
      {/* Header */}
      <div className="bg-[#f0f2f5] md:bg-background p-4 pb-2 border-b border-border/40">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-[#111b21]">Chats</h2>
          <div className="flex items-center gap-1">
            <button className="text-[#54656f] p-1.5 hover:bg-black/5 rounded-full transition-colors outline-none">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667781]" />
          <Input
            placeholder="Search or start new chat"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-9 bg-[#f0f2f5] border-none rounded-lg text-sm focus-visible:ring-0 placeholder:text-[#667781] shadow-none"
          />
        </div>

        <div className="flex gap-2 pb-2 overflow-x-auto scrollbar-none">
          {(["all", "AI", "HUMAN"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 flex-shrink-0 border",
                filter === f
                  ? "bg-[#00a884]/10 text-[#00a884] border-[#00a884]/20"
                  : "bg-[#f0f2f5] text-[#667781] border-transparent hover:bg-[#e9edef]"
              )}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto scrollbar-premium bg-white">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-fade-in">
            <p className="text-sm text-secondary-foreground/60">No chats found</p>
          </div>
        )}
        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 transition-all duration-150 hover:bg-[#f5f6f6] relative overflow-hidden group border-b border-[#f5f6f6]",
              activeId === c.id && "bg-[#ebebeb] hover:bg-[#ebebeb]"
            )}
          >
            {activeId === c.id && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00a884] z-10 animate-fade-in" />}
            
            <div className="relative flex-shrink-0 smooth-transition group-hover:scale-105">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-border shadow-sm">
                {c.mode === "AI" ? (
                  <Bot className="w-6 h-6 text-[#00a884]/70" />
                ) : (
                  <UserRound className="w-6 h-6 text-orange-500/70" />
                )}
              </div>
              <div className={cn(
                "absolute -right-0.5 -bottom-0.5 w-3.5 h-3.5 rounded-full border-2 border-background shadow-sm",
                c.mode === "AI" ? "bg-green-500" : "bg-orange-500"
              )} />
            </div>

            <div className="flex-1 min-w-0 pb-0.5">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[14.5px] font-semibold truncate text-[#111b21]">
                  {c.session_id}
                </span>
                <span className={cn(
                  "text-[11px] flex-shrink-0 ml-2",
                  activeId === c.id ? "text-[#00a884]" : "text-[#667781]"
                )}>
                  {c.last_message_time ? formatDate(c.last_message_time) : ""}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] text-[#667781] truncate leading-tight flex-1">
                  {c.last_message || "No messages yet"}
                </p>
                <div className="flex gap-1 flex-shrink-0">
                  {c.last_message_sender === "user" && (
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-orange-50 text-orange-600 border-orange-200 h-4 font-bold shadow-sm">
                      Pending
                    </Badge>
                  )}
                  {c.mode === "AI" && (
                    <Badge variant="outline" className="text-[9px] px-1 py-0 bg-green-50 text-green-600 border-green-200 h-4 font-bold shadow-sm">
                      AI
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
