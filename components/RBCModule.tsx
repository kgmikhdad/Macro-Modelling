import React, { useState, useEffect } from 'react';
import { RBCParams, RBCResult, CalibrationStats } from '../types';
import { solveRBC } from '../utils/econometrics';
import { Cpu, TrendingUp, BarChart2, BookOpen, Sparkles, RefreshCw, Zap, ArrowRight, CheckCircle2, AlertTriangle, Wand2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

interface RBCModuleProps {
    calibrationStats?: CalibrationStats | null;
}

export const RBCModule: React.FC<RBCModuleProps> = ({ calibrationStats }) => {
    const [params, setParams] = useState<RBCParams>({
        beta: 0.99,
        alpha: 0.33,
        delta: 0.025,
        techGrowth: 1.0,
        frisch: 1.0,
        persistence: 0.9,
        shockSize: 0.01
    });

    const [activeTab, setActiveTab] = useState<'steady' | 'dynamics' | 'golden'>('steady');
    const [results, setResults] = useState<RBCResult | null>(null);
    const [aiAnalysis, setAiAnalysis] = useState<string>("");
    const [loadingAi, setLoadingAi] = useState(false);

    useEffect(() => {
        setResults(solveRBC(params));
    }, [params]);

    const handleAutoCalibrate = () => {
        if (calibrationStats) {
            setParams(prev => ({
                ...prev,
                persistence: calibrationStats.persistence,
                shockSize: calibrationStats.volatility
            }));
        }
    };

    const handleAIAnalysis = async () => {
        if (!process.env.API_KEY) {
            setAiAnalysis("API Key not found in environment. Please configure process.env.API_KEY.");
            return;
        }

        setLoadingAi(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `
                Act as a senior macroeconomist. Analyze these RBC model results:
                Steady State:
                - Output/Capital Ratio: ${(1/results?.k_y_ratio!).toFixed(2)}
                - Consumption/Output: ${(results?.c_y_ratio! * 100).toFixed(1)}%
                - Investment/Output: ${(results?.i_y_ratio! * 100).toFixed(1)}%
                - Golden Rule Efficient? ${results?.is_dynamic_efficient ? "Yes" : "No"} (Current K/Y: ${results?.k_y_ratio.toFixed(2)} vs Golden: ${results?.golden_k_y.toFixed(2)})

                Shock Dynamics:
                - Persistence: ${params.persistence}
                - Labor Elasticity: ${params.frisch}

                Provide a 3-sentence economic interpretation of how this economy responds to a technology shock and whether it is saving optimally.
            `;
            
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            
            setAiAnalysis(response.text);
        } catch (error) {
            setAiAnalysis("Error generating analysis. Ensure API Key is valid.");
        } finally {
            setLoadingAi(false);
        }
    };

    const ParamSlider = ({ label, pKey, min, max, step, desc }: { label: string, pKey: keyof RBCParams, min: number, max: number, step: number, desc?: string }) => (
        <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium text-slate-300">{label}</span>
                <span className="text-primary-400 font-mono text-xs">{params[pKey]}</span>
            </div>
            <input 
                type="range" 
                min={min} max={max} step={step}
                value={params[pKey]}
                onChange={(e) => setParams(prev => ({ ...prev, [pKey]: Number(e.target.value) }))}
                className="w-full accent-primary-600 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
            {desc && <p className="text-[10px] text-slate-500 mt-1">{desc}</p>}
        </div>
    );

    const RatioCard = ({ label, value, subtext, highlight = false }: { label: string, value: string, subtext: string, highlight?: boolean }) => (
        <div className={`p-4 rounded-lg border flex flex-col items-center justify-center text-center transition-all ${highlight ? 'bg-primary-900/20 border-primary-500/50 shadow-lg shadow-primary-500/10' : 'bg-slate-800/50 border-slate-700'}`}>
            <span className="text-xs text-slate-400 uppercase tracking-wider mb-1">{label}</span>
            <span className={`text-2xl font-bold mb-1 ${highlight ? 'text-primary-400' : 'text-white'}`}>{value}</span>
            <span className="text-[10px] text-slate-500">{subtext}</span>
        </div>
    );

    if (!results) return <div>Calculating...</div>;

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 flex items-center gap-2">
                        <Zap size={24} className="text-blue-400" />
                        Dynamic RBC Laboratory
                    </h2>
                    <p className="text-slate-400 text-sm mt-1">Simulate general equilibrium responses to exogenous technology shocks.</p>
                </div>
                <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
                    <button 
                        onClick={() => setActiveTab('steady')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'steady' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Steady State
                    </button>
                    <button 
                        onClick={() => setActiveTab('dynamics')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'dynamics' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Impulse Responses
                    </button>
                    <button 
                        onClick={() => setActiveTab('golden')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'golden' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Golden Rule
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
                {/* Sidebar Controls */}
                <div className="col-span-12 lg:col-span-3 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
                        <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                            <SettingsIcon size={14} /> Structural Parameters
                        </h3>
                        <ParamSlider label="Discount Factor (β)" pKey="beta" min={0.90} max={0.999} step={0.001} desc="Household patience (time preference)" />
                        <ParamSlider label="Capital Share (α)" pKey="alpha" min={0.20} max={0.50} step={0.01} desc="Cobb-Douglas exponent" />
                        <ParamSlider label="Depreciation (δ)" pKey="delta" min={0.01} max={0.15} step={0.005} desc="Capital wear & tear rate" />
                        <ParamSlider label="Frisch Elasticity" pKey="frisch" min={0.1} max={4.0} step={0.1} desc="Labor supply sensitivity to wages" />
                    </div>

                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
                        <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                            <ActivityIcon size={14} /> Shock Config
                        </h3>
                        {calibrationStats && (
                            <div className="mb-4 bg-primary-900/20 border border-primary-500/30 rounded p-3">
                                <div className="text-[10px] text-primary-300 mb-2">
                                    Broadcast Data: ρ={calibrationStats.persistence}, σ={calibrationStats.volatility}
                                </div>
                                <button 
                                    onClick={handleAutoCalibrate}
                                    className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 text-white text-xs py-1.5 rounded transition-colors"
                                >
                                    <Wand2 size={12} /> Auto-Calibrate
                                </button>
                            </div>
                        )}
                        <ParamSlider label="Persistence (ρ)" pKey="persistence" min={0.0} max={0.99} step={0.01} desc="Autocorrelation of technology" />
                        <ParamSlider label="Shock Size (σ)" pKey="shockSize" min={0.005} max={0.05} step={0.005} desc="Standard deviation of innovation" />
                    </div>
                    
                    <div className="bg-gradient-to-br from-indigo-900/20 to-purple-900/20 p-4 rounded-xl border border-indigo-500/20">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-2">
                                <Sparkles size={14} /> AI Analysis
                            </h4>
                        </div>
                        <div className="text-xs text-slate-400 leading-relaxed min-h-[80px] mb-3">
                            {aiAnalysis || "Generate an economic interpretation of your current calibration..."}
                        </div>
                        <button 
                            onClick={handleAIAnalysis}
                            disabled={loadingAi}
                            className="w-full text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-2 rounded transition-colors disabled:opacity-50 font-medium"
                        >
                            {loadingAi ? "Analyzing..." : "Generate Insights"}
                        </button>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="col-span-12 lg:col-span-9 flex flex-col gap-6 overflow-y-auto">
                    
                    {/* STEADY STATE TAB */}
                    {activeTab === 'steady' && (
                        <div className="space-y-6 animate-fadeIn">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <RatioCard label="Interest Rate" value={`${(results.r_ss * 100).toFixed(2)}%`} subtext="Annualized Return" highlight />
                                <RatioCard label="Capital/Output" value={results.k_y_ratio.toFixed(2)} subtext="Capital Intensity" />
                                <RatioCard label="Investment Rate" value={`${(results.i_y_ratio * 100).toFixed(1)}%`} subtext="Share of GDP" />
                                <RatioCard label="Consumption Rate" value={`${(results.c_y_ratio * 100).toFixed(1)}%`} subtext="Share of GDP" />
                            </div>

                            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">
                                <h3 className="text-lg font-semibold mb-4 text-slate-200">Steady State Theory</h3>
                                <div className="prose prose-invert prose-sm max-w-none text-slate-400">
                                    <p>
                                        The long-run equilibrium is determined by the modified Golden Rule condition: 
                                        <code className="bg-slate-800 px-1 py-0.5 rounded mx-1 text-primary-400">1 = β(1 + r - δ)</code>.
                                    </p>
                                    <p className="mt-2">
                                        In this state, per-capita variables (Consumption, Capital) are constant (assuming zero population growth). 
                                        Investment exactly covers depreciation: <code className="bg-slate-800 px-1 py-0.5 rounded mx-1 text-primary-400">I = δK</code>.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* DYNAMICS TAB (IRF) */}
                    {activeTab === 'dynamics' && (
                        <div className="space-y-6 animate-fadeIn h-full flex flex-col">
                            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex-1 min-h-[400px]">
                                <h3 className="text-sm font-semibold text-slate-400 uppercase mb-4">Impulse Response to 1% Technology Shock</h3>
                                <ResponsiveContainer width="100%" height="90%">
                                    <LineChart data={results.irf}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                        <XAxis dataKey="t" stroke="#64748b" fontSize={12} label={{ value: 'Periods (Quarters)', position: 'bottom', offset: -5, fill: '#64748b' }} />
                                        <YAxis stroke="#64748b" fontSize={12} label={{ value: '% Deviation', angle: -90, position: 'left', fill: '#64748b' }} />
                                        <Tooltip 
                                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }}
                                            formatter={(val: number) => val.toFixed(2) + '%'}
                                        />
                                        <Legend verticalAlign="top" height={36} />
                                        <ReferenceLine y={0} stroke="#475569" />
                                        <Line type="monotone" dataKey="output" stroke="#3b82f6" strokeWidth={2} name="Output (Y)" dot={false} />
                                        <Line type="monotone" dataKey="consumption" stroke="#10b981" strokeWidth={2} name="Consumption (C)" dot={false} />
                                        <Line type="monotone" dataKey="investment" stroke="#f59e0b" strokeWidth={2} name="Investment (I)" dot={false} />
                                        <Line type="monotone" dataKey="labor" stroke="#ec4899" strokeWidth={2} name="Labor (L)" dot={false} strokeDasharray="5 5" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                                <h4 className="text-sm font-semibold text-white mb-2">Mechanism Explained</h4>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    A positive technology shock increases the Marginal Product of Capital and Labor. 
                                    Households respond by increasing savings (Investment booms) and working more (Substitution effect > Income effect).
                                    Consumption rises smoothly due to permanent income hypothesis (smoothing), while Investment is volatile.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* GOLDEN RULE TAB */}
                    {activeTab === 'golden' && (
                        <div className="space-y-6 animate-fadeIn">
                            <div className={`p-6 rounded-xl border ${results.is_dynamic_efficient ? 'bg-emerald-900/10 border-emerald-500/30' : 'bg-amber-900/10 border-amber-500/30'}`}>
                                <div className="flex items-start gap-4">
                                    <div className={`p-3 rounded-full ${results.is_dynamic_efficient ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        {results.is_dynamic_efficient ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-bold ${results.is_dynamic_efficient ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {results.is_dynamic_efficient ? 'Dynamically Efficient' : 'Dynamically Inefficient (Over-saving)'}
                                        </h3>
                                        <p className="text-slate-400 text-sm mt-1">
                                            {results.is_dynamic_efficient 
                                                ? "The economy is not over-accumulating capital. Trying to increase steady-state consumption would require saving MORE."
                                                : "The economy has too much capital. It could consume MORE in the long run by saving LESS."}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">
                                    <h4 className="text-sm font-semibold text-slate-400 uppercase mb-4">Current Economy</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                            <span className="text-slate-400">Capital/Output Ratio</span>
                                            <span className="text-white font-mono">{results.k_y_ratio.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                            <span className="text-slate-400">Implied Savings Rate</span>
                                            <span className="text-white font-mono">{(results.i_y_ratio * 100).toFixed(1)}%</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-2 opacity-10">
                                        <Sparkles size={100} />
                                    </div>
                                    <h4 className="text-sm font-semibold text-amber-400 uppercase mb-4">Golden Rule Target</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                            <span className="text-slate-400">Target Capital/Output</span>
                                            <span className="text-amber-200 font-mono font-bold">{results.golden_k_y.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                            <span className="text-slate-400">Target Savings Rate</span>
                                            <span className="text-amber-200 font-mono font-bold">{(results.golden_s * 100).toFixed(1)}%</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800">
                                <h3 className="text-sm font-semibold text-white mb-2">Distance to Efficiency</h3>
                                <div className="relative h-4 bg-slate-800 rounded-full mt-4 overflow-hidden">
                                    {/* Range indicator */}
                                    <div 
                                        className="absolute h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
                                        style={{ width: `${Math.min(100, (results.k_y_ratio / results.golden_k_y) * 50)}%` }} // Scaling for visual
                                    />
                                    {/* Marker for Golden Rule */}
                                    <div className="absolute top-0 bottom-0 w-1 bg-amber-400 z-10 shadow-[0_0_10px_rgba(251,191,36,0.8)]" style={{ left: '50%' }}></div>
                                </div>
                                <div className="flex justify-between text-xs text-slate-500 mt-2">
                                    <span>Zero Capital</span>
                                    <span className="text-amber-400 font-bold">Golden Rule (Max Consumption)</span>
                                    <span>Infinite Capital</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const SettingsIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
);

const ActivityIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
);