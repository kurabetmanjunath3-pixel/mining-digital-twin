import { useEffect, useRef, useState } from "react";
import { askAssistant, parseAnswer } from "./chatHelpers";

const MAX_QUESTION = 1000;

const EXAMPLES = [
  "What can I do on this website?",
  "Why does this place have this risk score?",
  "What is the difference between NDVI and BSI?",
  "How do I make a report for a mining lease?"
];


function Parts({ parts }) {
  return parts.map((part, index) =>
    part.bold
      ? <strong key={index}>{part.text}</strong>
      : <span key={index}>{part.text}</span>
  );
}

function Answer({ text }) {
  return parseAnswer(text).map((block, index) => {
    if (!block.list) {
      return block.lines.map((parts, line) => (
        <p key={`${index}-${line}`}><Parts parts={parts} /></p>
      ));
    }

    const List = block.list;

    return (
      <List key={index} start={block.start}>
        {block.lines.map((parts, line) => (
          <li key={line}><Parts parts={parts} /></li>
        ))}
      </List>
    );
  });
}


// Chat window. It stays mounted while closed, so that the conversation is
// still there when it opens again; it ends when the page is reloaded.
export default function Chat({ open, apiBaseUrl, getScreenState, onClose }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    }
  }, [messages, busy, open]);

  if (!open) {
    return null;
  }

  const ask = async (question) => {
    const text = question.trim();

    if (!text || busy) {
      return;
    }

    const asked = [...messages, { role: "user", text }];
    const controller = new AbortController();

    request.current = controller;
    setMessages(asked);
    setDraft("");
    setBusy(true);

    try {
      const answer = await askAssistant(
        apiBaseUrl, asked, getScreenState(), controller.signal
      );

      setMessages([...asked, { role: "assistant", text: answer }]);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      // The question goes back into the box, ready to be sent again
      setMessages([
        ...messages,
        { role: "error", text: error.message }
      ]);
      setDraft(text);
    }

    setBusy(false);
    inputRef.current?.focus();
  };

  const clear = () => {
    request.current?.abort();
    setMessages([]);
    setBusy(false);
    inputRef.current?.focus();
  };

  return (
    <section
      className="chat"
      aria-label="Ask AI"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <div className="chat-header">
        <h2>Ask AI</h2>

        {messages.length > 0 && (
          <button type="button" onClick={clear}>
            New chat
          </button>
        )}

        <button
          type="button"
          className="chat-close"
          aria-label="Close Ask AI"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div ref={listRef} className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-start">
            <p>
              Ask about the maps, scores, methods or the place you have
              selected, in any language.
            </p>

            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => ask(example)}
              >
                {example}
              </button>
            ))}
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`chat-message ${message.role}`}
            role={message.role === "error" ? "alert" : undefined}
          >
            {message.role === "assistant"
              ? <Answer text={message.text} />
              : message.text}
          </div>
        ))}

        {busy && <div className="chat-message assistant">Thinking…</div>}
      </div>

      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
      >
        <textarea
          ref={inputRef}
          rows={2}
          aria-label="Your question"
          placeholder="Type a question"
          value={draft}
          maxLength={MAX_QUESTION}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // isComposing: Enter that only confirms a typed character
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              ask(draft);
            }
          }}
        />

        <button type="submit" disabled={busy || !draft.trim()}>
          Send
        </button>
      </form>

      <p className="chat-note">
        AI answers can be wrong. Questions go to Google Gemini, which may use
        them to improve its products. Do not enter private information.
      </p>
    </section>
  );
}
