import { useState, useEffect } from "react";
import { Conversation } from "@/hooks/useConversations";
import { useCrmFields } from "@/hooks/useCrmFields";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { User, Mail, Calendar, Users, Info, Save, X, Phone } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  conversation: Conversation;
  onClose: () => void;
}

export default function ContactProfile({ conversation, onClose }: Props) {
  const { fields } = useCrmFields();
  const [metadata, setMetadata] = useState<Record<string, any>>(conversation.metadata || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMetadata(conversation.metadata || {});
  }, [conversation.metadata]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("conversations")
        .update({ metadata })
        .eq("id", conversation.id);

      if (error) throw error;
      toast.success("Profile updated!");
    } catch (err: any) {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: string, value: any) => {
    setMetadata(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="w-full md:w-[320px] h-full bg-white border-l border-border flex flex-col animate-in slide-in-from-right duration-300">
      <div className="p-4 border-b border-border flex items-center justify-between bg-slate-50">
        <h3 className="font-bold text-[#111b21] flex items-center gap-2">
          <Info className="w-4 h-4 text-[#00a884]" />
          Contact Details
        </h3>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-full">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-premium">
        {/* Header Summary */}
        <div className="flex flex-col items-center text-center space-y-2 pb-4 border-b border-border/40">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-sm">
            <User className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-lg truncate px-2">{conversation.session_id}</h4>
            <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
              {conversation.mode} Mode
            </Badge>
          </div>
        </div>

        {/* Dynamic Fields */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#667781] uppercase tracking-widest">
            Custom Information
          </div>
          
          {fields.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4 bg-slate-50 rounded-lg border border-dashed border-border/60">
              No custom fields defined in Settings.
            </p>
          ) : (
            fields.map((field) => (
              <div key={field.id} className="space-y-1.5 group">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-semibold text-[#54656f] group-focus-within:text-primary transition-colors">
                    {field.label}
                  </Label>
                  <code className="text-[9px] text-muted-foreground bg-slate-100 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {field.key}
                  </code>
                </div>
                <Input
                  className="h-9 bg-slate-50 border-border/40 focus:bg-white transition-all shadow-none text-sm"
                  value={metadata[field.key] || ""}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}...`}
                />
              </div>
            ))
          )}
        </div>

        {/* Global Notes */}
        <div className="space-y-2 pt-4 border-t border-border/40">
           <Label className="text-[11px] font-bold text-[#667781] uppercase tracking-widest">
            Internal Agent Notes
          </Label>
          <Textarea 
            placeholder="Add private notes about this customer..."
            className="min-h-[100px] bg-slate-50 border-border/40 resize-none text-sm shadow-none"
            value={metadata['agent_notes'] || ""}
            onChange={(e) => updateField('agent_notes', e.target.value)}
          />
        </div>
      </div>

      <div className="p-4 bg-slate-50 border-t border-border mt-auto">
        <Button 
          className="w-full h-11 bg-[#00a884] hover:bg-[#06cf9c] shadow-md gap-2"
          onClick={handleSave}
          disabled={saving}
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </div>
  );
}

function Badge({ children, variant = "secondary", className }: any) {
  return (
    <span className={cn(
      "px-2 py-0.5 rounded-full font-medium shadow-sm",
      variant === "secondary" ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-primary/10 text-primary border border-primary/20",
      className
    )}>
      {children}
    </span>
  );
}
