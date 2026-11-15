import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

const BookingCodeContext = createContext(null);

// Accepts 3, "3", "3odds", "3 odds", "10 ODDS" -> "3odds" / "10odds".
// Anything non-numeric is kept as typed (trimmed), so custom labels still work.
export function normalizeType(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return raw;
  const match = raw.match(/^(\d+)\s*(odds?)?$/i);
  return match ? `${parseInt(match[1], 10)}odds` : raw;
}

function normalizePayload(data = {}) {
  const out = { ...data };
  if ("type" in out) out.type = normalizeType(out.type);
  return out;
}

export function BookingCodeProvider({ children }) {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCodes = useCallback(async () => {
    const { data, error } = await supabase
      .from("booking_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load booking codes:", error.message);
      return;
    }
    setCodes(data || []);
  }, []);

  useEffect(() => {
    fetchCodes().finally(() => setLoading(false));

    const channel = supabase
      .channel("booking-codes-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "booking_codes" },
        () => fetchCodes()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchCodes]);

  // All write functions return { error } (null on success) so the admin UI can show failures.
  const addCode = useCallback(
    async (data) => {
      const { error } = await supabase
        .from("booking_codes")
        .insert(normalizePayload(data));
      if (error) {
        console.error("Failed to add booking code:", error.message);
        return { error };
      }
      await fetchCodes();
      return { error: null };
    },
    [fetchCodes]
  );

  const updateCode = useCallback(
    async (id, changes) => {
      const { error } = await supabase
        .from("booking_codes")
        .update(normalizePayload(changes))
        .eq("id", id);
      if (error) {
        console.error("Failed to update booking code:", error.message);
        return { error };
      }
      await fetchCodes();
      return { error: null };
    },
    [fetchCodes]
  );

  const removeCode = useCallback(
    async (id) => {
      const { error } = await supabase.from("booking_codes").delete().eq("id", id);
      if (error) {
        console.error("Failed to delete booking code:", error.message);
        return { error };
      }
      await fetchCodes();
      return { error: null };
    },
    [fetchCodes]
  );

  const value = { codes, loading, addCode, updateCode, removeCode, refresh: fetchCodes };

  return (
    <BookingCodeContext.Provider value={value}>
      {children}
    </BookingCodeContext.Provider>
  );
}

export function useBookingCodes() {
  const ctx = useContext(BookingCodeContext);
  if (!ctx) {
    throw new Error("useBookingCodes must be used within a BookingCodeProvider");
  }
  return ctx;
}