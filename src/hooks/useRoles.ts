import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

export function useRoles(userId?: string | null) {
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const prevUserIdRef = useRef<string | null | undefined>(userId);

  useEffect(() => {
    // Clear roles and set loading when userId changes to prevent stale data
    if (prevUserIdRef.current !== userId) {
      prevUserIdRef.current = userId;
      setRoles([]);
      setLoading(true);
      setError(null);
    }

    const fetchRoles = async () => {
      if (!userId) {
        setRoles([]);
        setLoading(false);
        return;
      }
      
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);
        
      if (error) {
        setError(error.message);
        setRoles([]);
      } else {
        setRoles((data || []).map((r) => r.role));
      }
      setLoading(false);
    };

    fetchRoles();
    // Re-fetch when auth changes (simple channel via onAuthStateChange)
    const { data } = supabase.auth.onAuthStateChange(() => {
      // Only refetch if userId matches current user
      if (userId) {
        fetchRoles();
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [userId]);

  const isAdmin = roles.includes("admin");
  const isStaff = roles.includes("staff");
  const isManager = roles.includes("manager");

  return { roles, isAdmin, isStaff, isManager, loading, error };
}
