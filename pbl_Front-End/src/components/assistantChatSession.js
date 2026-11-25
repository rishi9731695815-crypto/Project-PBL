const STORAGE_PREFIX = "jansahay-assistant-chat-session:";

function storageKey(userId) {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

export function readAssistantChat(userId, fallbackText, personalizedGreeting = fallbackText) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(userId)) || "null");
    const valid = Array.isArray(saved) && saved.every((message) =>
      ["assistant", "user"].includes(message?.role) && typeof message.text === "string"
    );
    if (valid && saved.length) {
      // Refresh the untouched welcome bubble with the signed-in user's name.
      if (saved.length === 1 && saved[0].role === "assistant") {
        return [{ ...saved[0], text: personalizedGreeting }];
      }
      return saved;
    }
  } catch {
    // Start a fresh conversation when session storage is unavailable or malformed.
  }
  return [{ role: "assistant", text: fallbackText }];
}

export function saveAssistantChat(userId, messages) {
  try {
    sessionStorage.setItem(storageKey(userId), JSON.stringify(messages));
  } catch {
    // The visible conversation still works for this page session.
  }
}
