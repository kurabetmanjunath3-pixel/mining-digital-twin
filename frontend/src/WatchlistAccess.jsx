import { useState } from "react";


// Sign-in line of the shared watchlist, with its messages
export default function WatchlistAccess({ watchlist }) {
  const [formOpen, setFormOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (!watchlist.shared) {
    return null;
  }

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);

    if (await watchlist.signIn(password)) {
      setFormOpen(false);
    }

    setPassword("");
    setBusy(false);
  };

  const answerImport = async (accepted) => {
    setBusy(true);
    await watchlist.answerImport(accepted);
    setBusy(false);
  };

  return (
    <div className="watchlist-access">

      {watchlist.signedIn && (
        <div className="watchlist-access-row">
          <span>Signed in. Everyone sees your changes.</span>

          <button type="button" onClick={watchlist.signOut}>
            Sign out
          </button>
        </div>
      )}

      {!watchlist.signedIn && !formOpen && (
        <div className="watchlist-access-row">
          <span>Shared list, view only.</span>

          <button type="button" onClick={() => setFormOpen(true)}>
            Sign in to edit
          </button>
        </div>
      )}

      {!watchlist.signedIn && formOpen && (
        <form onSubmit={submit}>
          {/* Lets password managers save the password under a name */}
          <input
            type="text"
            name="username"
            value="watchlist"
            autoComplete="username"
            readOnly
            hidden
          />

          <label>
            <span>Watchlist password</span>

            <input
              type="password"
              name="password"
              value={password}
              maxLength={200}
              autoComplete="current-password"
              autoFocus
              required
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <div className="watchlist-access-row">
            <button type="submit" disabled={busy}>
              {busy ? "Checking..." : "Sign in"}
            </button>

            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setPassword("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {watchlist.importCount > 0 && (
        <div className="watchlist-import">
          <span>
            This browser has {watchlist.importCount} saved{" "}
            {watchlist.importCount === 1 ? "place" : "places"} that{" "}
            {watchlist.importCount === 1 ? "is" : "are"} not on the shared
            list. The copy in this browser is kept either way.
          </span>

          <div className="watchlist-access-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => answerImport(true)}
            >
              Add to shared list
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => answerImport(false)}
            >
              No, thanks
            </button>
          </div>
        </div>
      )}

      {watchlist.error && (
        <div className="watchlist-access-error" role="alert">
          {watchlist.error}
        </div>
      )}

    </div>
  );
}
