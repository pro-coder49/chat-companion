import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const WEBHOOK_URL = "https://n8n.srv1279436.hstgr.cloud/webhook/0fbf23b3-af92-478d-8669-7655e7d99cbb";

export default function ColdOutreach() {
  const [phone, setPhone] = useState("");
  const [intent, setIntent] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim();
    const cleanIntent = intent.trim();

    if (!cleanPhone || !cleanIntent) return;
    setSending(true);

    try {
      // 1. Check if number already exists
      const { data: existing } = await supabase
        .from("conversations")
        .select("session_id")
        .eq("session_id", cleanPhone)
        .maybeSingle();

      if (existing) {
        toast.error("This number already has an active conversation!");
        setSending(false);
        return;
      }

      // 2. Create the conversation in database (Default mode is 'AI')
      const { error: convError } = await supabase
        .from("conversations")
        .insert({ session_id: cleanPhone, mode: "AI" });

      if (convError) throw convError;

      // 3. Insert the outreach message
      const { error: msgError } = await supabase
        .from("messages")
        .insert({
          session_id: cleanPhone,
          sender: "ai",
          message: cleanIntent,
          status: "sent"
        });

      if (msgError) throw msgError;

      // 4. Trigger the Webhook
      await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          session_id: cleanPhone, 
          message: cleanIntent 
        }),
      });

      toast.success("Outreach sent and conversation created!");
      setPhone("");
      setIntent("");
    } catch (e: any) {
      toast.error(e.message || "Failed to send outreach");
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-full bg-background">
      <div className="w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Cold Outreach</h2>
            <p className="text-sm text-muted-foreground">Send a targeted message to a new contact</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="phone" className="text-sm">Phone Number</Label>
            <Input
              id="phone"
              placeholder="+1234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="intent" className="text-sm">Target Reason / Intent</Label>
            <Textarea
              id="intent"
              placeholder="e.g., Interested in Bali vacation packages"
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              className="mt-1 min-h-[100px]"
            />
          </div>
          <Button type="submit" disabled={!phone.trim() || !intent.trim() || sending} className="w-full">
            <Send className="w-4 h-4 mr-2" />
            {sending ? "Sending..." : "Send Outreach"}
          </Button>
        </form>
      </div>
    </div>
  );
}
