/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  Target, 
  ChevronRight, 
  Play, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  Video, 
  Image as ImageIcon,
  Loader2,
  ArrowRight,
  Trophy,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SwingService, AnalysisResult } from './services/swingService';

// Extend window for AI Studio API key selection
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const swingService = new SwingService();

export default function App() {
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [goal, setGoal] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(hasKey);
    } else {
      // Fallback for local dev or if not in AI Studio
      setHasApiKey(true);
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        setError('Video file is too large. Please upload a file smaller than 50MB.');
        return;
      }
      setVideo(file);
      setVideoPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleAnalyze = async () => {
    if (!video || !goal) {
      setError('Please provide both a video and a goal.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    try {
      const base64 = await fileToBase64(video);
      const analysis = await swingService.analyzeSwing(base64, goal);
      setResult(analysis);
    } catch (err) {
      console.error(err);
      setError('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!hasApiKey) {
      await handleSelectKey();
    }
    
    setIsGeneratingVideo(true);
    try {
      const prompt = `A professional golf swing video showing perfect form for: ${goal}. Cinematic lighting, 4k, slow motion.`;
      const url = await swingService.generateSwingVideo(prompt);
      setGeneratedVideoUrl(url);
    } catch (err) {
      console.error(err);
      setError('Video generation failed.');
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!hasApiKey) {
      await handleSelectKey();
    }

    setIsGeneratingImage(true);
    try {
      const description = `A professional visualization of a perfect golf swing impact position for: ${goal}.`;
      const url = await swingService.generatePerfectSwingImage(description, "1K");
      setGeneratedImageUrl(url);
    } catch (err) {
      console.error(err);
      setError('Image generation failed.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-emerald-500/30">
      {/* Hero Section */}
      <header className="relative h-[70vh] flex items-center justify-center overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0A0A0A] z-10" />
          <img 
            src="https://images.unsplash.com/photo-1535131749006-b7f58c99034b?q=80&w=2070&auto=format&fit=crop" 
            alt="Golf Course" 
            className="w-full h-full object-cover opacity-40 scale-105"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="relative z-20 text-center px-6 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-3 py-1 mb-6 text-xs font-semibold tracking-widest uppercase bg-emerald-500/20 text-emerald-400 rounded-full border border-emerald-500/30">
              AI-Powered Performance
            </span>
            <h1 className="text-6xl md:text-8xl font-bold tracking-tighter mb-6 leading-none">
              SWING<span className="text-emerald-500">PRO</span> AI
            </h1>
            <p className="text-xl md:text-2xl text-white/60 mb-10 font-light max-w-2xl mx-auto leading-relaxed">
              Analyze your swing against the world's best. Identify gaps, master your form, and achieve your goals with precision.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={() => document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="group px-8 py-4 bg-white text-black font-bold rounded-full flex items-center gap-2 hover:bg-emerald-500 hover:text-white transition-all duration-300 transform hover:scale-105"
              >
                Start Analysis <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              {!hasApiKey && (
                <button 
                  onClick={handleSelectKey}
                  className="px-8 py-4 bg-white/5 border border-white/10 rounded-full font-semibold hover:bg-white/10 transition-all"
                >
                  Configure AI Key
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-24">
        {/* Upload Section */}
        <section id="upload-section" className="mb-32">
          <div className="grid lg:grid-cols-2 gap-16 items-start">
            <div className="space-y-8">
              <div>
                <h2 className="text-4xl font-bold mb-4">Upload Your Swing</h2>
                <p className="text-white/50 text-lg">Record your swing from the side or behind for the best analysis results.</p>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`relative group cursor-pointer border-2 border-dashed rounded-3xl p-12 transition-all duration-300 flex flex-col items-center justify-center gap-6 ${
                  video ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="video/*"
                  className="hidden"
                />
                
                {videoPreview ? (
                  <video 
                    src={videoPreview} 
                    className="w-full max-h-[400px] rounded-2xl object-cover shadow-2xl"
                    controls
                  />
                ) : (
                  <>
                    <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                      <Upload className="w-8 h-8 text-white/40 group-hover:text-white transition-colors" />
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-semibold mb-1">Drop your video here</p>
                      <p className="text-white/40">or click to browse files</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-8 bg-white/5 p-10 rounded-3xl border border-white/10">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                  <Target className="w-6 h-6 text-emerald-500" />
                </div>
                <h3 className="text-2xl font-bold">What's your goal?</h3>
              </div>
              
              <textarea 
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g., I want to fix my slice and increase my driving distance by 20 yards."
                className="w-full h-40 bg-black/40 border border-white/10 rounded-2xl p-6 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none"
              />

              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing || !video || !goal}
                className="w-full py-5 bg-emerald-500 text-black font-bold rounded-2xl flex items-center justify-center gap-3 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-[0.98]"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Analyzing Performance...
                  </>
                ) : (
                  <>
                    <Zap className="w-6 h-6" />
                    Analyze My Swing
                  </>
                )}
              </button>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Results Section */}
        <AnimatePresence>
          {result && (
            <motion.section 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-24"
            >
              {/* Pro Comparison */}
              <div className="grid lg:grid-cols-3 gap-12">
                <div className="lg:col-span-2 space-y-12">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-3xl bg-white/10 flex items-center justify-center">
                      <Trophy className="w-8 h-8 text-yellow-500" />
                    </div>
                    <div>
                      <h2 className="text-4xl font-bold">Pro Comparison</h2>
                      <p className="text-white/50">Your swing profile matches most closely with <span className="text-white font-semibold">{result.prosComparison.proName}</span>.</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="bg-white/5 p-8 rounded-3xl border border-white/10">
                      <h4 className="flex items-center gap-2 text-emerald-400 font-bold mb-6 uppercase tracking-wider text-sm">
                        <CheckCircle2 className="w-4 h-4" /> Similarities
                      </h4>
                      <ul className="space-y-4">
                        {result.prosComparison.similarities.map((item, i) => (
                          <li key={i} className="flex gap-3 text-white/70">
                            <span className="text-emerald-500 font-mono">0{i+1}</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-white/5 p-8 rounded-3xl border border-white/10">
                      <h4 className="flex items-center gap-2 text-red-400 font-bold mb-6 uppercase tracking-wider text-sm">
                        <AlertCircle className="w-4 h-4" /> Key Differences
                      </h4>
                      <ul className="space-y-4">
                        {result.prosComparison.differences.map((item, i) => (
                          <li key={i} className="flex gap-3 text-white/70">
                            <span className="text-red-500 font-mono">0{i+1}</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="bg-emerald-500 p-8 rounded-3xl text-black">
                    <h4 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Sparkles className="w-6 h-6" /> AI Insights
                    </h4>
                    <p className="font-medium leading-relaxed opacity-90">
                      Based on your goal to "{goal}", we've identified {result.gaps.length} critical areas for adjustment.
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="text-lg font-bold px-2">Identified Gaps</h4>
                    {result.gaps.map((gap, i) => (
                      <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                          {i+1}
                        </div>
                        <p className="text-sm text-white/80">{gap}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Suggestions & Generation */}
              <div className="grid lg:grid-cols-2 gap-16">
                <div className="space-y-8">
                  <h3 className="text-3xl font-bold">Actionable Suggestions</h3>
                  <div className="space-y-6">
                    {result.suggestions.map((suggestion, i) => (
                      <motion.div 
                        key={i}
                        whileHover={{ x: 10 }}
                        className="flex gap-6 p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex-shrink-0 flex items-center justify-center">
                          <ArrowRight className="w-6 h-6 text-emerald-500" />
                        </div>
                        <p className="text-lg text-white/80 leading-relaxed">{suggestion}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="space-y-8">
                  <h3 className="text-3xl font-bold">Visualize Perfection</h3>
                  <p className="text-white/50">Use our generative AI to see exactly how your swing should look based on your unique mechanics.</p>
                  
                  <div className="grid sm:grid-cols-2 gap-6">
                    <button 
                      onClick={handleGenerateVideo}
                      disabled={isGeneratingVideo}
                      className="group p-8 bg-white/5 border border-white/10 rounded-3xl flex flex-col items-center gap-4 hover:bg-white/10 transition-all text-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                        {isGeneratingVideo ? <Loader2 className="w-8 h-8 animate-spin text-blue-500" /> : <Video className="w-8 h-8 text-blue-500" />}
                      </div>
                      <div>
                        <p className="font-bold mb-1">Generate Veo Video</p>
                        <p className="text-xs text-white/40">Animate your form into a pro swing</p>
                      </div>
                    </button>

                    <button 
                      onClick={handleGenerateImage}
                      disabled={isGeneratingImage}
                      className="group p-8 bg-white/5 border border-white/10 rounded-3xl flex flex-col items-center gap-4 hover:bg-white/10 transition-all text-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                        {isGeneratingImage ? <Loader2 className="w-8 h-8 animate-spin text-purple-500" /> : <ImageIcon className="w-8 h-8 text-purple-500" />}
                      </div>
                      <div>
                        <p className="font-bold mb-1">Generate Pro Image</p>
                        <p className="text-xs text-white/40">High-res visualization of impact</p>
                      </div>
                    </button>
                  </div>

                  {/* Generated Content Display */}
                  <AnimatePresence>
                    {(generatedVideoUrl || generatedImageUrl) && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mt-8 space-y-8"
                      >
                        {generatedVideoUrl && (
                          <div className="space-y-4">
                            <h4 className="text-sm font-bold uppercase tracking-widest text-blue-400">Perfect Swing Animation</h4>
                            <video src={generatedVideoUrl} controls className="w-full rounded-2xl border border-white/10 shadow-2xl" />
                          </div>
                        )}
                        {generatedImageUrl && (
                          <div className="space-y-4">
                            <h4 className="text-sm font-bold uppercase tracking-widest text-purple-400">Impact Visualization</h4>
                            <img src={generatedImageUrl} alt="Generated Swing" className="w-full rounded-2xl border border-white/10 shadow-2xl" referrerPolicy="no-referrer" />
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/10 py-12 mt-32">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center font-bold text-black">S</div>
            <span className="text-xl font-bold tracking-tighter">SWINGPRO AI</span>
          </div>
          <p className="text-white/30 text-sm">© 2026 SwingPro AI. Powered by Google Gemini & Veo.</p>
          <div className="flex gap-6 text-white/40 text-sm">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
