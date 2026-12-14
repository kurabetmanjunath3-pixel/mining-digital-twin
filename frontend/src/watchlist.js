// Watchlist helpers without React: browser storage, server calls, CSV cells.

const STORAGE_KEY = "minetwin-watchlist";
const IMPORT_ANSWERED_KEY = "minetwin-watchlist-import-answered";


// ---------- this browser ----------

export function readLocalItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Unable to load saved watchlist:", error);
    return [];
  }
}

export function writeLocalItems(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Unable to save watchlist:", error);
  }
}

export function isImportAnswered() {
  try {
    return localStorage.getItem(IMPORT_ANSWERED_KEY) === "yes";
  } catch {
    return true;
  }
}

export function setImportAnswered() {
  try {
    localStorage.setItem(IMPORT_ANSWERED_KEY, "yes");
  } catch {
    // The question simply comes back next time
  }
}


// ---------- server ----------

// The session cookie is only sent to the same site. During development the
// page is on "localhost" and the API on "127.0.0.1", which count as two.
export function sameSiteUrl(apiBaseUrl, pageHost) {
  return pageHost === "localhost"
    ? apiBaseUrl.replace("//127.0.0.1", "//localhost")
    : apiBaseUrl;
}

export function createWatchlistApi(baseUrl) {
  const call = async (method, path, body) => {
    const response = await fetch(`${baseUrl}/api${path}`, {
      method,
      credentials: "include",
      // Lets the last edit finish when the page is closed
      keepalive: method !== "GET",
      headers:
        body === undefined
          ? undefined
          : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const error = new Error(
        typeof data?.detail === "string"
          ? data.detail
          : "The watchlist could not be reached. Try again."
      );
      error.status = response.status;
      throw error;
    }

    return data;
  };

  const place = (id) => `/watchlist/${encodeURIComponent(id)}`;

  return {
    me: () => call("GET", "/auth/me"),
    signIn: (password) => call("POST", "/auth/login", { password }),
    signOut: () => call("POST", "/auth/logout", {}),
    list: async () => (await call("GET", "/watchlist")).items,
    add: (item) => call("POST", "/watchlist", item),
    change: (id, changes) => call("PATCH", place(id), changes),
    remove: (id) => call("DELETE", place(id))
  };
}


// ---------- CSV ----------

// A spreadsheet runs a cell that starts with = + - or @ as a formula.
// A leading ' makes it plain text. Real numbers, such as -2, stay numbers.
export function toCsvCell(value) {
  let text = value == null ? "" : String(value);

  if (
    /^\s*[=+\-@]|^[\t\r]/.test(text) &&
    !/^-?\d+(\.\d+)?$/.test(text)
  ) {
    text = `'${text}`;
  }

  return `"${text.replaceAll('"', '""')}"`;
}
