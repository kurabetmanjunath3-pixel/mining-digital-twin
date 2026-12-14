import { useCallback, useEffect, useRef, useState } from "react";

import {
  createWatchlistApi,
  isImportAnswered,
  readLocalItems,
  sameSiteUrl,
  setImportAnswered,
  writeLocalItems
} from "./watchlist";

const SAVE_DELAY_MS = 800;


// The watchlist, from one of two places:
// - shared: on the server. Everyone sees it, signed-in users change it.
// - not shared: in this browser only, until the server has a password.
export function useWatchlist(apiBaseUrl) {
  const [api] = useState(() =>
    createWatchlistApi(sameSiteUrl(apiBaseUrl, window.location.hostname))
  );

  const [localItems, setLocalItems] = useState(readLocalItems);
  const [sharedItems, setSharedItems] = useState([]);
  const [shared, setShared] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const [importAnswered, setImportDone] = useState(isImportAnswered);

  // Edits not sent yet: id -> { changes, timer }
  const pending = useRef(new Map());

  const refresh = useCallback(async () => {
    try {
      const me = await api.me();

      if (me.configured) {
        const items = await api.list();

        setSharedItems(
          items.map((item) => ({
            ...item,
            ...pending.current.get(item.id)?.changes
          }))
        );
      }

      setShared(me.configured);
      setSignedIn(me.signedIn);
      return me;
    } catch (problem) {
      console.error("Unable to load the shared watchlist:", problem);
      return null;
    }
  }, [api]);

  // A change that failed: say why, and show what the server really has
  const fail = useCallback(
    async (problem) => {
      await refresh();
      setError(
        problem.status === 401
          ? "Your sign-in has ended. Sign in again."
          : problem.message
      );
    },
    [refresh]
  );

  const send = useCallback(
    (id) => {
      const edit = pending.current.get(id);

      if (!edit) {
        return;
      }

      clearTimeout(edit.timer);
      pending.current.delete(id);
      api.change(id, edit.changes).catch(fail);
    },
    [api, fail]
  );

  const sendAll = useCallback(() => {
    for (const id of [...pending.current.keys()]) {
      send(id);
    }
  }, [send]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("pagehide", sendAll);
    return () => window.removeEventListener("pagehide", sendAll);
  }, [refresh, sendAll]);

  // Only the browser's own list is written here, never the shared one
  useEffect(() => {
    writeLocalItems(localItems);
  }, [localItems]);


  const add = async (item) => {
    if (!shared) {
      setLocalItems((current) =>
        current.some((other) => other.id === item.id)
          ? current
          : [...current, item]
      );
      return;
    }

    setError("");

    try {
      const saved = await api.add(item);

      setSharedItems((current) => [
        ...current.filter((other) => other.id !== saved.id),
        saved
      ]);
    } catch (problem) {
      await fail(problem);
    }
  };

  const change = (id, changes) => {
    const apply = (current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      );

    if (!shared) {
      setLocalItems(apply);
      return;
    }

    setError("");
    setSharedItems(apply);

    const earlier = pending.current.get(id);
    clearTimeout(earlier?.timer);

    pending.current.set(id, {
      changes: { ...earlier?.changes, ...changes },
      timer: setTimeout(() => send(id), SAVE_DELAY_MS)
    });
  };

  const remove = async (id) => {
    const apply = (current) => current.filter((item) => item.id !== id);

    if (!shared) {
      setLocalItems(apply);
      return;
    }

    setError("");
    clearTimeout(pending.current.get(id)?.timer);
    pending.current.delete(id);

    try {
      await api.remove(id);
      setSharedItems(apply);
    } catch (problem) {
      await fail(problem);
    }
  };

  const signIn = async (password) => {
    setError("");

    try {
      await api.signIn(password);
    } catch (problem) {
      setError(problem.message);
      return false;
    }

    const me = await refresh();

    if (me && !me.signedIn) {
      setError("This browser blocked the sign-in cookie.");
    }

    return Boolean(me?.signedIn);
  };

  const signOut = async () => {
    setError("");
    sendAll();

    try {
      await api.signOut();
      setSignedIn(false);
    } catch (problem) {
      setError(problem.message);
    }
  };


  // Places saved in this browser before the list was shared
  const sharedIds = new Set(sharedItems.map((item) => item.id));

  const importable =
    shared && signedIn && !importAnswered
      ? localItems.filter((item) => !sharedIds.has(item.id))
      : [];

  const answerImport = async (accepted) => {
    setError("");

    if (accepted) {
      try {
        for (const item of importable) {
          await api.add({ ...item, note: item.note ?? "" });
        }
      } catch (problem) {
        await fail(problem);
        return;
      }

      await refresh();
    }

    setImportAnswered();
    setImportDone(true);
  };

  return {
    items: shared ? sharedItems : localItems,
    shared,
    signedIn,
    canEdit: !shared || signedIn,
    error,
    importCount: importable.length,
    refresh,
    add,
    change,
    remove,
    signIn,
    signOut,
    answerImport
  };
}
