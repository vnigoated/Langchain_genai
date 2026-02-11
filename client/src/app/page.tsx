"use strict";
"use client";

import { useState } from "react";
import axios from "axios";

interface EvaluationResult {
  plagiarism: {
    isAiGenerated: boolean;
    score: number;
    details: string;
    sources?: { url: string }[];
  };
  content: {
    score: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
  };
}

export default function Home() {
  const [text, setText] = useState("");
  const [question, setQuestion] = useState("What are the benefits of drinking water?");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState("");
  const [showContent, setShowContent] = useState(false);

  const handleEvaluate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    setShowContent(false);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const response = await axios.post(`${apiUrl}/api/evaluate`, { text, question });
      setResult(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to evaluate text. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black p-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white p-8 shadow-lg rounded-lg">

        <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">Test Evaluator</h1>

        {/* Input Section - Hide if we have a result (optional, but cleaner for "pages") */}
        {!result && (
          <>
            <div className="mb-4">
              <label className="block font-semibold mb-2 text-gray-700">Question:</label>
              <input
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>

            <div className="mb-6">
              <label className="block font-semibold mb-2 text-gray-700">Student Answer:</label>
              <textarea
                className="w-full p-3 border border-gray-300 rounded h-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste answer text here..."
              />
            </div>

            <button
              onClick={handleEvaluate}
              disabled={loading || !text.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded transition duration-200 disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Evaluate Submission"}
            </button>
            {error && <p className="text-red-600 mt-4 text-center">{error}</p>}
          </>
        )}

        {/* Results Section */}
        {result && (
          <div className="mt-2">

            {/* Stage 1: Benchmark Check */}
            {!showContent ? (
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-4">Benchmark Analysis</h2>

                {result.plagiarism.isAiGenerated ? (
                  <div className="bg-red-50 border border-red-200 rounded p-6 mb-6">
                    <div className="text-5xl mb-4">❌</div>
                    <h3 className="text-xl font-bold text-red-700 mb-2">Validation Failed</h3>
                    <p className="text-red-800 mb-2">High probability of AI-generated content detected.</p>
                    <p className="font-mono text-sm bg-red-100 p-2 rounded inline-block">AI Score: {result.plagiarism.score}%</p>
                    <div className="mt-6">
                      <button
                        onClick={() => setResult(null)}
                        className="text-sm underline text-gray-500 hover:text-gray-800"
                      >
                        Try Another Submission
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded p-6 mb-6">
                    <div className="text-5xl mb-4">✅</div>
                    <h3 className="text-xl font-bold text-green-700 mb-2">Benchmark Cleared</h3>
                    <p className="text-green-800 mb-4">Submission appears authentic and ready for evaluation.</p>

                    {/* Plagiarism Warning if sources exist (even if not AI) */}
                    {result.plagiarism.sources && result.plagiarism.sources.length > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 p-3 rounded mb-4 text-left">
                        <p className="text-yellow-800 text-sm font-bold">⚠️ Note: Potential Plagiarism Sources Found</p>
                        <ul className="list-disc pl-5 text-xs text-yellow-700 mt-1">
                          {result.plagiarism.sources.slice(0, 3).map((s, i) => (
                            <li key={i} className="truncate">{s.url}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <button
                      onClick={() => setShowContent(true)}
                      className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded transition duration-200"
                    >
                      Proceed to Evaluation Results &rarr;
                    </button>
                  </div>
                )}
              </div>
            ) : (
              // Stage 2: Content Evaluation
              <div className="animate-fade-in">
                <button
                  onClick={() => setShowContent(false)}
                  className="mb-4 text-sm text-gray-500 hover:text-black"
                >
                  &larr; Back to Benchmark
                </button>

                <div className="bg-white border rounded-lg p-6">
                  <div className="flex justify-between items-center mb-6 border-b pb-4">
                    <h2 className="text-2xl font-bold">Evaluation Report</h2>
                    <div className="text-center">
                      <span className="block text-sm text-gray-500 uppercase tracking-wide">Grade</span>
                      <span className={`text-3xl font-bold ${result.content.score >= 70 ? 'text-green-600' : result.content.score >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {result.content.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="mb-6">
                    <h3 className="font-bold text-gray-700 mb-2">Feedback Summary</h3>
                    <p className="text-gray-800 leading-relaxed bg-gray-50 p-4 rounded">{result.content.feedback}</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-bold text-green-700 mb-3 flex items-center">
                        <span className="mr-2">👍</span> Strengths
                      </h3>
                      <ul className="space-y-2">
                        {result.content.strengths.map((s, i) => (
                          <li key={i} className="flex items-start text-sm text-gray-700">
                            <span className="mr-2 text-green-500">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-bold text-amber-700 mb-3 flex items-center">
                        <span className="mr-2">💡</span> Improvements
                      </h3>
                      <ul className="space-y-2">
                        {result.content.improvements.map((s, i) => (
                          <li key={i} className="flex items-start text-sm text-gray-700">
                            <span className="mr-2 text-amber-500">•</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t text-center">
                    <button
                      onClick={() => { setResult(null); setShowContent(false); setText(""); }}
                      className="bg-gray-800 hover:bg-black text-white py-2 px-6 rounded"
                    >
                      Start New Evaluation
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
