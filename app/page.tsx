"use client";

import { useState } from "react";

export default function Home() {
  const [asinInput, setAsinInput] = useState("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>(
    [],
  );
  const [input, setInput] = useState("");

  const extractAsin = (text: string) => {
    const urlPattern = /(?:dp|gp\/product)\/([A-Z0-9]{10})/i;
    const match = text.match(urlPattern);
    return match ? match[1].toUpperCase() : text.toUpperCase();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setAsinInput(extractAsin(val));
  };

  const handleScrape = async () => {
    if (!asinInput.trim()) return alert("Please enter an ASIN first!");

    setLoading(true);
    setData(null);
    setMessages([]);

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asin: asinInput.trim() }),
      });
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      } else {
        alert("Failed to fetch product. Ensure the ASIN is valid.");
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/vectorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asin: asinInput.trim(),
          title: data.product_title || data.title,
          price: data.product_price || data.price,
          reviews: data.top_reviews || data.reviews,
        }),
      });
      const result = await res.json();
      if (result.success) alert(`Synced ${asinInput} to Rufus Brain!`);
    } catch (e) {
      console.error(e);
    }
    setSyncing(false);
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const newMessages = [...messages, { role: "user", content: input }];
    setMessages(newMessages);
    setInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });
      const result = await res.json();
      setMessages([
        ...newMessages,
        { role: "assistant", content: result.content },
      ]);
    } catch (e) {
      console.error(e);
    }
    setChatLoading(false);
  };

  return (
    <main className="p-10 flex flex-col items-center min-h-screen bg-[#0f1111] text-white font-sans">
      <h1 className="text-4xl font-black mb-4 text-[#febd69]">RUFUS TWIN</h1>
      <p className="text-gray-400 mb-8">Paste an Amazon URL or ASIN to begin</p>

      <div className="flex gap-2 mb-10 w-full max-w-md">
        <input
          type="text"
          value={asinInput}
          onChange={handleInputChange}
          placeholder="Paste Amazon Link here..."
          className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#febd69] text-white"
        />
        <button
          onClick={handleScrape}
          disabled={loading || !asinInput}
          className="bg-[#febd69] text-black font-bold px-6 py-3 rounded-lg hover:bg-[#f3a847] disabled:bg-gray-600 transition-all"
        >
          {loading ? "Ingesting..." : "Ingest"}
        </button>
      </div>

      {data && (
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-500">
          <div className="bg-white text-black p-6 rounded-2xl shadow-2xl flex flex-col h-fit">
            <div className="flex-1">
              <h2 className="font-bold text-xl mb-2 leading-tight">
                {data.product_title || data.title}
              </h2>
              <p className="text-green-700 font-black text-2xl mb-4">
                ${data.product_price || data.price}
              </p>

              <button
                onClick={handleSync}
                disabled={syncing}
                className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 disabled:bg-gray-400 transition-all flex items-center justify-center gap-2"
              >
                {syncing ? "Syncing to Brain..." : "🚀 Sync to Rufus Brain"}
              </button>
            </div>

            <div className="mt-8 border-t pt-4">
              <h3 className="text-xs font-bold uppercase text-gray-400 tracking-widest mb-3">
                Review Snippets
              </h3>
              <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                {(data.top_reviews || data.reviews)
                  ?.slice(0, 5)
                  .map((r: any, i: number) => (
                    <div
                      key={i}
                      className="text-xs italic bg-gray-100 p-3 rounded-lg border-l-4 border-yellow-400"
                    >
                      "{r.comment || r.review_comment}"
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded-2xl p-6 flex flex-col h-[600px] border border-gray-700 shadow-2xl">
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 text-center px-10">
                  <div className="text-4xl mb-4">🤖</div>
                  <p>Product synced. Ask me anything!</p>
                </div>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`p-4 rounded-2xl text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-blue-600 text-white rounded-tr-none max-w-[85%]"
                        : "bg-gray-700 text-gray-100 rounded-tl-none max-w-[85%] border border-gray-600"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-700 p-4 rounded-2xl rounded-tl-none text-xs text-gray-400 animate-pulse">
                    Analyzing...
                  </div>
                </div>
              )}
            </div>
            <form
              onSubmit={handleChat}
              className="flex gap-2 pt-4 border-t border-gray-700"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Rufus logic..."
                className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#febd69]"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="bg-[#febd69] text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-[#f3a847] transition-colors"
              >
                Ask
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
