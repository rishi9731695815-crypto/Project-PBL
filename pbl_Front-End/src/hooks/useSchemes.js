import { useCallback, useEffect, useMemo, useState } from "react";
import { getSchemes } from "../services/api.js";
export function useSchemes() {
  const [schemes, setSchemes] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const refresh = useCallback(async () => { setLoading(true); try { setSchemes(await getSchemes()); setError(""); } catch (e) { setError(e.message || "Unable to load schemes."); } finally { setLoading(false); } }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const categories = useMemo(() => [...new Set(schemes.map((s) => s.category).filter(Boolean))].sort(), [schemes]);
  return { schemes, categories, loading, error, refresh, setSchemes };
}
