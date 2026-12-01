import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import "./Ask-her.css";
import Navbar from "./Navbar";
import { apiUrl } from "./api";

export default function ChatPage() {
  const savedToken = localStorage.getItem("authToken");

  // Initialize state directly from localStorage if it exists
  const [messages, setMessages] = useState(() => {
    try {
      const savedChat = localStorage.getItem("askHerChatHistory");
      const parsed = savedChat ? JSON.parse(savedChat) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const SUGGESTIONS = [
    "I am feeling dizzy is that normal",
    "What not to eat for hormonal balance",
    "i have not seen my period in 3days should I be worried",
    "How to minimize cramps",
  ];

  // Persist conversation whenever messages change
  useEffect(() => {
    localStorage.setItem("askHerChatHistory", JSON.stringify(messages));
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const messageText = textToSend || input;
    if (!messageText.trim()) return;

    const userMsg = { sender: "user", text: messageText };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await fetch(apiUrl("/ask-ai"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${savedToken}`,
        },
        body: JSON.stringify({ message: messageText }),
      });

      const data = await res.json();
      const reply =
        data.reply ||
        data.error ||
        data.message ||
        "Sorry, I couldn't generate a response. Please try again.";

      setMessages((prev) => [...prev, { sender: "ai", text: String(reply) }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: "Connection error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Clear Chat Option for User Convenience
  const handleClearHistory = () => {
    if (
      window.confirm("Do you want to delete this chat conversation history?")
    ) {
      setMessages([]);
      localStorage.removeItem("askHerChatHistory");
    }
  };

  const renderMessageContent = (msg) => {
    // User messages stay plain text; AI answers render full Markdown.
    if (msg.sender === "ai") {
      return (
        <div className="bubble-content-text markdown-content">
          <ReactMarkdown>{msg.text}</ReactMarkdown>
        </div>
      );
    }
    return <p style={{ margin: 0 }}>{msg.text}</p>;
  };

  return (
    <main className="chatpage">
      <Navbar />
      <div className="chatpage-container">
        <header
          className="chatpage-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div className="feature-icon" aria-hidden="true">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="3em"
                height="3em"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                <path d="M9 11h6" />
                <path d="M9 15h4" />
              </svg>
            </div>
            <h1 className="chatpage-title">Her Assistant</h1>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              style={{
                background: "transparent",
                border: "none",
                color: "#c62828",
                fontSize: "0.85rem",
                cursor: "pointer",
                fontWeight: "500",
              }}
            >
              Clear Chat History
            </button>
          )}
        </header>

        <div className="chat-window">
          {messages.length === 0 ? (
            <div className="suggestions-grid">
              {SUGGESTIONS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="suggestion-chip"
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : (
            <div className="message-stream">
              {messages.map((msg, index) => (
                <div key={index} className={`message-bubble ${msg.sender}`}>
                  {renderMessageContent(msg)}
                </div>
              ))}
              {loading && (
                <div className="message-bubble ai loading-dots">Thinking...</div>
              )}
            </div>
          )}
        </div>

        <form
          className="chat-input-form"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <div className="input-wrapper">
            <span className="search-icon" aria-hidden="true">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="2em"
                height="2em"
                viewBox="0 0 48 48"
              >
                <path d="M0 0h48v48H0z" fill="none" />
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.607 5.5c7.772 0 14.045 6.304 14.045 14.107a14.026 14.026 0 0 1-14.045 14.045C11.804 33.652 5.5 27.38 5.5 19.607A14.09 14.09 0 0 1 19.607 5.5m9.923 24.03L42.5 42.5"
                />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Ask me anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
          </div>
        </form>
      </div>
    </main>
  );
}
