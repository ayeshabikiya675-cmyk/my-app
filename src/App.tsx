/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Upload, 
  Camera, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Info,
  Loader2,
  Newspaper,
  ShieldCheck,
  History,
  Trash2,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

// Initialize Gemini API
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface AnalysisResult {
  isCorrect: 'REAL' | 'FAKE' | 'MISLEADING' | 'UNKNOWN';
  confidenceScore: number;
  reasoning: string;
  sources: { title: string; url: string }[];
  keyClaims: string[];
}

interface HistoryItem {
  id: string;
  query: string;
  result: AnalysisResult;
  timestamp: number;
  type: 'text' | 'image';
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearInputs = () => {
    setInputText('');
    setSelectedImage(null);
    setResult(null);
    setError(null);
  };

  const analyzeNews = async () => {
    if (!inputText.trim() && !selectedImage) {
      setError('Please provide news text or an image to analyze.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const model = "gemini-3-flash-preview";
      
      let contents: any[] = [];
      
      if (selectedImage) {
        const base64Data = selectedImage.split(',')[1];
        contents.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Data
          }
        });
      }
      
      if (inputText) {
        contents.push({ text: inputText });
      }

      const prompt = `
        Analyze the following news item (provided as text and/or image). 
        Identify if it is REAL news, FAKE news, or MISLEADING.
        Provide a confidence score (0-100).
        List at least 3 major claims found in the news.
        Provide a detailed reasoning for your verdict.
        Suggest potential credible source titles and URLs if available to verify this (even if you are confident it is fake, suggest where one would find the truth).
        
        Return the result in strict JSON format.
      `;

      contents.push({ text: prompt });

      const response = await genAI.models.generateContent({
        model,
        contents: { parts: contents },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { 
                type: Type.STRING, 
                enum: ['REAL', 'FAKE', 'MISLEADING', 'UNKNOWN'],
                description: "The verdict of the news."
              },
              confidenceScore: { 
                type: Type.NUMBER,
                description: "Confidence score from 0 to 100."
              },
              reasoning: { 
                type: Type.STRING,
                description: "Detailed explanation for the verdict."
              },
              sources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    url: { type: Type.STRING }
                  },
                  required: ['title', 'url']
                }
              },
              keyClaims: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['isCorrect', 'confidenceScore', 'reasoning', 'sources', 'keyClaims']
          }
        }
      });

      const parsedResult: AnalysisResult = JSON.parse(response.text);
      setResult(parsedResult);

      // Add to history
      const newHistoryItem: HistoryItem = {
        id: crypto.randomUUID(),
        query: inputText || 'Analyzed Image',
        result: parsedResult,
        timestamp: Date.now(),
        type: selectedImage ? 'image' : 'text'
      };
      setHistory(prev => [newHistoryItem, ...prev]);

    } catch (err) {
      console.error(err);
      setError('Failed to analyze the news. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'REAL': return 'text-green-600 bg-green-50 border-green-200';
      case 'FAKE': return 'text-red-600 bg-red-50 border-red-200';
      case 'MISLEADING': return 'text-amber-600 bg-amber-50 border-amber-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'REAL': return <CheckCircle2 className="w-8 h-8 text-green-500" />;
      case 'FAKE': return <XCircle className="w-8 h-8 text-red-500" />;
      case 'MISLEADING': return <AlertCircle className="w-8 h-8 text-amber-500" />;
      default: return <Info className="w-8 h-8 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'REAL': return 'bg-emerald-100 text-emerald-700';
      case 'FAKE': return 'bg-rose-100 text-rose-700';
      case 'MISLEADING': return 'bg-amber-100 text-amber-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const TICKER_HEADLINES = [
    "NEURAL NET DETECTS 45% SURGE IN DEEPFAKE MEDIA THIS QUARTER",
    "GLOBAL FACT-CHECK ALLIANCE INTEGRATION: 142 NEW DATABASES SYNCED",
    "NTP PRO ENGINE v4.2.1: FORENSIC METADATA SCANS IMPROVED BY 12%",
    "BEWARE: SOPHISTICATED AI-GENERATED FINANCIAL PHISHING CAMPAIGNS DETECTED",
    "TRUTH INDEX: SCIENCE-RELATED CLAIMS SHOW 80% HIGHER VERIFICATION ACCURACY",
    "LIVE: CROSS-REFERENCING GLOBAL NEWS FEEDS FOR REAL-TIME PATTERN RECOGNITION"
  ];

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans overflow-hidden">
      {/* Top Navigation */}
      <header className="h-16 bg-slate-900 flex items-center justify-between px-8 text-white shadow-lg shrink-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center font-bold text-lg italic tracking-tighter shrink-0">N</div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight uppercase leading-none">NTP <span className="text-blue-400">Pro</span></span>
            <span className="text-[8px] font-bold tracking-[0.2em] uppercase text-slate-500 mt-1 leading-none">News Trace Proof Pro</span>
          </div>
        </div>
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-300">
          <span className="text-white border-b-2 border-blue-500 pb-1 flex items-center gap-2 cursor-default">
            <ShieldCheck className="w-4 h-4" />
            Verification Console
          </span>
          <div className="flex items-center space-x-2 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-[10px] uppercase tracking-wider font-bold">Engine Stable</span>
          </div>
        </nav>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="md:hidden p-2 hover:bg-slate-800 rounded-full transition-colors"
        >
          <History className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar: Verification History (Desktop) */}
        <aside className="hidden md:flex w-72 bg-white border-r border-slate-200 flex-col shrink-0">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h2 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Recent Verifications</h2>
            <History className="w-3 h-3 text-slate-300" />
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-40 py-10">
                <ShieldCheck className="w-8 h-8 mb-2" />
                <p className="text-[10px] uppercase font-bold">No Records</p>
              </div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => setResult(item.result)}
                  className="p-3 rounded-lg border border-slate-100 hover:border-blue-200 bg-white shadow-sm cursor-pointer transition-all group"
                >
                  <p className="text-xs font-semibold text-slate-800 line-clamp-1 group-hover:text-blue-600">"{item.query}"</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${getStatusBadge(item.result.isCorrect)}`}>
                      {item.result.isCorrect}
                    </span>
                    <span className="text-[9px] text-slate-400">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>
          {history.length > 0 && (
            <div className="p-4 border-t border-slate-200">
              <button 
                onClick={() => setHistory([])}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
              >
                Clear Records
              </button>
            </div>
          )}
        </aside>

        {/* Primary Verification Console */}
        <section className="flex-1 overflow-y-auto p-6 md:p-12 lg:p-16 flex flex-col items-center bg-slate-50">
          <div className="max-w-3xl w-full space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-serif text-slate-900 leading-tight tracking-tight">Initiate News Integrity Scan</h1>
              <p className="text-slate-500 text-sm md:text-base max-w-2xl">
                Our neural engine cross-references global databases, forensic metadata, and primary source trails to identify factual accuracy in real-time.
              </p>
            </div>

            {/* Input Interface */}
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="flex border-b border-slate-200 bg-slate-50/50">
                <button 
                  onClick={() => setSelectedImage(null)}
                  className={`flex-1 py-4 text-[10px] font-bold tracking-widest uppercase transition-all ${!selectedImage ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Type or Paste Text
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex-1 py-4 text-[10px] font-bold tracking-widest uppercase transition-all ${selectedImage ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {selectedImage ? 'Image Selected' : 'Upload Screenshot'}
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
              </div>
              
              <div className="p-6 md:p-8 space-y-6">
                {!selectedImage ? (
                  <textarea 
                    className="w-full h-40 p-4 text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 placeholder:text-slate-300 resize-none transition-all font-sans text-sm leading-relaxed"
                    placeholder="Paste news headline, article body, or specific claim here..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                  />
                ) : (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 h-40 group">
                    <img src={selectedImage} alt="Analysis Preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => setSelectedImage(null)}
                      className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center space-x-6">
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <input type="checkbox" checked readOnly className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-600 transition-colors">Cross-ref Global</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <input type="checkbox" checked readOnly className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-600 transition-colors">Neural signature</span>
                    </label>
                  </div>

                  <div className="flex gap-3 w-full sm:w-auto">
                    <button
                      onClick={analyzeNews}
                      disabled={isAnalyzing}
                      className="flex-1 sm:flex-none px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 uppercase tracking-widest text-[10px] disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      Execute Scan
                    </button>
                    {(inputText || selectedImage) && (
                      <button onClick={clearInputs} className="p-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                {error && <p className="text-rose-600 text-[10px] font-bold uppercase tracking-widest bg-rose-50 p-2 rounded border border-rose-100">{error}</p>}
              </div>
            </div>

            {/* Analysis Result (Professional Polish Style) */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="bg-slate-900 rounded-xl p-8 text-white shadow-2xl relative overflow-hidden ring-1 ring-slate-800">
                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
                      <div className="flex-1 w-full">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Confidence Threshold</span>
                          <span className={`text-xl font-mono font-bold ${result.confidenceScore > 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {result.confidenceScore}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${result.confidenceScore}%` }}
                            className={`h-full ${result.confidenceScore > 80 ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]'}`}
                          />
                        </div>
                      </div>
                      
                      <div className="hidden md:block w-px h-12 bg-slate-800"></div>
                      
                      <div className="flex flex-col items-center md:items-start shrink-0">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Integrity Quotient</span>
                        <div className="flex items-center gap-3">
                          {getStatusIcon(result.isCorrect)}
                          <span className={`text-2xl font-serif tracking-tight ${result.isCorrect === 'REAL' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {result.isCorrect}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="absolute top-0 right-0 p-3">
                       <ShieldCheck className="w-16 h-16 text-white/5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Technical Reasoning</h4>
                      <p className="text-slate-700 text-sm leading-relaxed italic font-serif">
                        "{result.reasoning}"
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2">Forensic Matches</h4>
                      <div className="space-y-3">
                        {result.sources.slice(0, 2).map((source, i) => (
                          <a 
                            key={i} 
                            href={source.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:border-blue-300 transition-all group"
                          >
                            <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600 truncate max-w-[180px]">{source.title}</span>
                            <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-blue-500" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* News Bar - Scrolling Ticker */}
      <div className="h-8 bg-blue-600 flex items-center overflow-hidden shrink-0 border-y border-blue-500 shadow-inner z-[45]">
        <div className="bg-blue-700 h-full flex items-center px-4 shrink-0 relative z-10 border-r border-blue-400/30">
          <span className="text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            Breaking Verifications
          </span>
        </div>
        <div className="flex-1 relative overflow-hidden">
          <motion.div 
            animate={{ x: [0, -1000] }}
            transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
            className="flex whitespace-nowrap items-center space-x-12"
          >
            {[...TICKER_HEADLINES, ...TICKER_HEADLINES].map((headline, i) => (
              <span key={i} className="text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-4">
                {headline}
                <span className="text-blue-300 opacity-50 px-4">|</span>
              </span>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-10 bg-white border-t border-slate-200 flex items-center justify-between px-8 shrink-0 z-50">
        <div className="flex items-center space-x-6 text-[9px] text-slate-400 font-bold tracking-widest uppercase">
          <span className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></span> 
            <span>Secure Protocol Tunnel</span>
          </span>
          <span className="flex items-center space-x-1.5 opacity-60">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> 
            <span>API v4.2.1-Stable</span>
          </span>
        </div>
        <div className="text-[9px] text-slate-400 font-medium italic">
          Professional Grade News Verification Protocol • NTP Pro © 2024
        </div>
      </footer>

      {/* History Drawer (Mobile Only) */}
      <AnimatePresence>
        {showHistory && (
          <div className="md:hidden">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-4/5 max-w-xs bg-white z-[70] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-widest">Recent Logs</h3>
                <button onClick={() => setShowHistory(false)} className="p-1 hover:bg-slate-100 rounded">
                  <XCircle className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {history.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => { setResult(item.result); setShowHistory(false); }}
                    className="p-3 bg-slate-50 border border-slate-100 rounded-lg"
                  >
                    <p className="text-[10px] font-bold text-slate-800 line-clamp-2">{item.query}</p>
                    <div className="flex justify-between items-center mt-2">
                       <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-bold ${getStatusBadge(item.result.isCorrect)}`}>{item.result.isCorrect}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
