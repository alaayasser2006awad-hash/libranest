import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// Loads data from the backend when the page opens or when "path" changes.
// Call reload() after a change to fetch fresh data (the old data stays visible meanwhile).
export function useLoad(path) {
  const [state, setState] = useState({ path: null, data: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await api(path);
        if (!cancelled) setState({ path, data: result, error: '' });
      } catch (err) {
        if (!cancelled) setState({ path, data: null, error: err.message });
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [path, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // "loading" is true until the data for the current path has arrived
  const loading = state.path !== path;
  return {
    data: loading ? null : state.data,
    loading,
    error: loading ? '' : state.error,
    reload,
  };
}

// Runs a button action. The action returns a success text, or throws an error.
// "message" is shown to the person, "busy" disables the buttons meanwhile.
export function useAction() {
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ type: 'success', text });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    setBusy(false);
  }

  return { message, busy, run };
}
