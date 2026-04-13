import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type CrmFieldDefinition = {
  id: string;
  label: string;
  key: string;
  type: string;
};

export function useCrmFields() {
  const [fields, setFields] = useState<CrmFieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFields = async () => {
    try {
      const { data, error } = await supabase
        .from("crm_field_definitions")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) throw error;
      setFields(data || []);
    } catch (err) {
      console.error("Error fetching CRM fields:", err);
    } finally {
      setLoading(false);
    }
  };

  const addField = async (label: string) => {
    const key = label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    try {
      const { error } = await supabase
        .from("crm_field_definitions")
        .insert([{ label, key }]);
      
      if (error) throw error;
      toast.success(`Field "${label}" added!`);
      fetchFields();
    } catch (err: any) {
      toast.error(err.message || "Failed to add field");
    }
  };

  const removeField = async (id: string) => {
    try {
      const { error } = await supabase
        .from("crm_field_definitions")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      toast.success("Field removed");
      fetchFields();
    } catch (err: any) {
      toast.error("Failed to remove field");
    }
  };

  useEffect(() => {
    fetchFields();

    const channel = supabase
      .channel("crm-fields-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crm_field_definitions" },
        () => fetchFields()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { fields, loading, addField, removeField };
}
