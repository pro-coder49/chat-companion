import { useState } from "react";
import { useCrmFields } from "@/hooks/useCrmFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings, Plus, Trash2, Database, Copy, Check } from "lucide-react";
import { toast } from "sonner";

export default function CrmSettings() {
  const { fields, loading, addField, removeField } = useCrmFields();
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [copied, setCopied] = useState(false);

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;
    addField(newFieldLabel.trim());
    setNewFieldLabel("");
  };

  const sqlSetup = `-- RUN THIS IN YOUR SUPABASE SQL EDITOR
-- 1. Add metadata column
ALTER TABLE public.conversations 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- 2. Create field definitions table
CREATE TABLE IF NOT EXISTS public.crm_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL UNIQUE,
  key TEXT NOT NULL UNIQUE,
  type TEXT DEFAULT 'text',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.crm_field_definitions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'crm_field_definitions' 
    AND policyname = 'Authenticated users can manage fields'
  ) THEN
    CREATE POLICY "Authenticated users can manage fields" 
    ON public.crm_field_definitions FOR ALL TO authenticated USING (true);
  END IF;
END $$;

-- 4. Enable Realtime (Defensive)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'crm_field_definitions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.crm_field_definitions;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;
END $$;

-- 5. Enable Deletion Permissions (CRITICAL for Chat Delete)
-- Runs safely even if policies already exist
DO $$ BEGIN
  -- Conversations
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'conversations' AND policyname = 'Authenticated users can delete conversations') THEN
    CREATE POLICY "Authenticated users can delete conversations" ON public.conversations FOR DELETE TO authenticated USING (true);
  END IF;

  -- Messages
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'messages' AND policyname = 'Authenticated users can delete messages') THEN
    CREATE POLICY "Authenticated users can delete messages" ON public.messages FOR DELETE TO authenticated USING (true);
  END IF;

  -- n8n history support (optional table)
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'n8n_chat_histories') THEN
    ALTER TABLE public.n8n_chat_histories ENABLE ROW LEVEL SECURITY;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'n8n_chat_histories' AND policyname = 'Authenticated users can delete history') THEN
      CREATE POLICY "Authenticated users can delete history" ON public.n8n_chat_histories FOR DELETE TO authenticated USING (true);
    END IF;
  END IF;
END $$;

-- 6. Performance Indices (Crucial for Speed at Scale)
-- Combine session_id and created_at to instantly fetch the latest message without scanning
CREATE INDEX IF NOT EXISTS idx_messages_session_created ON public.messages(session_id, created_at DESC);
-- Index for conversation mode to speed up filters
CREATE INDEX IF NOT EXISTS idx_conversations_mode ON public.conversations(mode);
`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlSetup);
    setCopied(true);
    toast.success("SQL copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
          <Settings className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">CRM Settings</h2>
          <p className="text-muted-foreground">Manage your custom fields and database configuration</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Field Manager */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              Custom CRM Fields
            </CardTitle>
            <CardDescription>
              Define the labels you want to see in the contact profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddField} className="flex gap-2">
              <Input
                placeholder="e.g. Travel Date, Pax Count..."
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                className="bg-slate-50 border-border/40"
              />
              <Button type="submit" disabled={!newFieldLabel.trim()}>
                Add
              </Button>
            </form>

            <div className="space-y-2 mt-4">
              {loading ? (
                <p className="text-xs text-muted-foreground">Loading fields...</p>
              ) : fields.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No custom fields defined yet.</p>
              ) : (
                fields.map((f) => (
                  <div key={f.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-border/20 group">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{f.label}</span>
                      <code className="text-[10px] bg-slate-200 px-1 rounded text-slate-600">{f.key}</code>
                    </div>
                    <button
                      onClick={() => removeField(f.id)}
                      className="text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Database Setup */}
        <Card className="border-border/40 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-500" />
              Database Initialization
            </CardTitle>
            <CardDescription>
              Copy and run this SQL query in your Supabase SQL Editor to enable custom fields.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative group">
              <pre className="text-[10px] bg-slate-900 text-slate-300 p-4 rounded-lg overflow-x-auto max-h-[150px] scrollbar-thin">
                {sqlSetup}
              </pre>
              <Button
                size="sm"
                variant="secondary"
                className="absolute top-2 right-2 h-7 gap-1 shadow-md"
                onClick={copySql}
              >
                {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy SQL"}
              </Button>
            </div>
            <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg flex gap-3">
              <div className="text-blue-500 mt-0.5 text-xs">ℹ️</div>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                Running this query adds the <b>metadata</b> column to conversations and the <b>definitions</b> table for this UI.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Automation Guide */}
      <Card className="border-border/40 shadow-sm">
        <CardHeader>
          <CardHeader className="p-0">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                <Plus className="w-4 h-4 text-emerald-600" />
              </span>
              n8n Automation Guide
            </CardTitle>
            <CardDescription>
              How to update these custom fields from your n8n workflows.
            </CardDescription>
          </CardHeader>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-[#111b21]">1. API Endpoint</h4>
              <p className="text-xs text-muted-foreground">
                Target the **conversations** table with a **PATCH** request filtered by **session_id**.
              </p>
              <div className="bg-slate-50 p-3 rounded-md border border-border/40 font-mono text-[10px] break-all">
                {"{{SUPABASE_URL}}/rest/v1/conversations?session_id=eq.{{PHONE_NUMBER}}"}
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-[#111b21]">2. JSON Payload</h4>
              <p className="text-xs text-muted-foreground">
                Send a **metadata** object containing your custom keys.
              </p>
              <div className="bg-slate-900 text-slate-300 p-3 rounded-md font-mono text-[10px]">
                <pre>
{`{
  "metadata": {
${fields.length > 0 ? fields.map(f => `    "${f.key}": "your_value_here"`).join(',\n') : '    "travel_date": "2024-12-25"'}
  }
}`}
                </pre>
              </div>
            </div>
          </div>
          
          <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg flex gap-3 mt-2">
            <div className="text-amber-500 mt-0.5 text-xs">⚠️</div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              **Important**: Supabase PATCH requests for JSONB columns overwrite the entire column by default. Ensure your n8n workflow sends **all** metadata keys you want to preserve, or uses a special JSONB merge function.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
