import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Users, Split, TrendingDown, Globe, Landmark, Coins, Settings, PlayCircle, Wand2 } from 'lucide-react';
import { ExtendedHANKParams, ExtendedHANKResult, CalibrationStats } from '../types';
import { solveExtendedHANK } from '../utils/econometrics';

interface HANKModuleProps {
    calibrationStats?: CalibrationStats | null;
}

export const HANKModule: React.FC<HANKModuleProps> = ({ calibrationStats }) => {
    const [params, setParams] = useState<ExtendedHANKParams>({
        // Households
        lambda: 0.30, 
        sigma: 1.0,
        chi: 1.0,
        
        // Production
        kappa: 0.1,
        beta: 0.99,

        // Policy
        phi_pi: 1.5,
        phi_y: 0.125,
        rho_i: 0.7,

        // Open Economy
        isOpenEconomy: false,
        alpha_open: 0.2,
        eta_trade: 1.5,

        // Fiscal
        isFiscalActive: false,
        phi_t: 0.1,
        gamma_g: 0.2,

        // Financial
        isFinancialFriction: false,
        nu: 0.05,

        // Shocks
        shock_type: 'monetary',
        shock_size: 0.25,
        rho_shock: 0.8
    });

    const [results, setResults] = useState<ExtendedHANKResult[]>([]);
    const [activeConfigTab, setActiveConfigTab] = useState<'structural' | 'shocks' | 'sectors'>('structural');

    useEffect(() => {
        setResults(solveExtendedHANK(params));
    }, [params]);

    const handleAutoCalibrate = () => {
        if (calibrationStats) {
            setParams(prev => ({
                ...prev,
                rho_shock: calibrationStats.persistence,
                shock_size: calibrationStats.volatility * 10 // Scaling because shocks in HANK are often percentage points
            }));
        }
    };

    const Slider = ({ label, pKey, min, max, step, suffix = "" }: { label: string, pKey: keyof ExtendedHANKParams, min: number, max: number, step: number, suffix?: string }) => (
        <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium text-slate-300">{label}</span>
                <span className="text-primary-400 font-mono text-xs font-bold">{Number(params[pKey]).toFixed(2)}{suffix}</span>
            </div>
            <input 
                type="range" 
                min={min} max={max} step={step}
                value={Number(params[pKey])}
                onChange={(e) => setParams(prev => ({ ...prev, [pKey]: Number(e.target.value) }))}
                className="w-full accent-primary-600 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
        </div>
    );

    const Toggle = ({ label, pKey }: { label: string, pKey: keyof ExtendedHANKParams }) => (
        <div className="flex items-center justify-between p-3 bg-slate-950 rounded border border-slate-800 mb-3">
            <span className="text-sm text-slate-300">{label}</span>
            <button 
                onClick={() => setParams(prev => ({ ...prev, [pKey]: !prev[pKey] }))}
                className={`w-10 h-5 rounded-full relative transition-colors ${params[pKey] ? 'bg-primary-600' : 'bg-slate-700'}`}
            >
                <div className={`w-3 h-3 bg-white rounded-full absolute top-1 transition-all ${params[pKey] ? 'left-6' : 'left-1'}`} />
            </button>
        </div>
    );

    // Color Palette
    const colors = {
        y: '#3b82f6', // blue
        pi: '#ef4444', // red
        i: '#fbbf24', // amber
        c_s: '#10b981', // emerald
        c_h: '#a855f7', // purple
        nx: '#06b6d4', // cyan
        spread: '#f97316' // orange
    };

    return (
        <div className="h-full flex flex-col animate-fadeIn">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6 border-b border-slate-800 pb-4">
                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                    <Users size={24} />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        Extended HANK Studio
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-500 border border-slate-700 font-normal">Medium-Scale DSGE</span>
                    </h2>
                    <p className="text-slate-400 text-sm">
                        Advanced heterogeneous agent simulation with open economy, fiscal, and financial blocks.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
                
                {/* CONFIGURATION SIDEBAR */}
                <div className="col-span-12 lg:col-span-3 flex flex-col gap-4 max-h-[calc(100vh-200px)]">
                    
                    {/* Tabs */}
                    <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
                        {['sectors', 'structural', 'shocks'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveConfigTab(tab as any)}
                                className={`flex-1 py-2 text-xs font-medium rounded capitalize ${activeConfigTab === tab ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 overflow-y-auto custom-scrollbar flex-1">
                        
                        {activeConfigTab === 'sectors' && (
                            <div className="animate-fadeIn">
                                <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                                    <Globe size={14} /> Model Topology
                                </h3>
                                <Toggle label="Open Economy (NX & FX)" pKey="isOpenEconomy" />
                                <Toggle label="Fiscal Authority Rule" pKey="isFiscalActive" />
                                <Toggle label="Financial Frictions" pKey="isFinancialFriction" />
                                
                                {params.isOpenEconomy && (
                                    <div className="mt-4 pt-4 border-t border-slate-800">
                                        <Slider label="Import Share (α)" pKey="alpha_open" min={0.1} max={0.5} step={0.05} />
                                        <Slider label="Trade Elasticity (η)" pKey="eta_trade" min={0.5} max={3.0} step={0.1} />
                                    </div>
                                )}
                            </div>
                        )}

                        {activeConfigTab === 'structural' && (
                            <div className="animate-fadeIn">
                                <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                                    <Split size={14} /> HANK Core
                                </h3>
                                <Slider label="HtM Share (λ)" pKey="lambda" min={0.0} max={0.7} step={0.05} />
                                <Slider label="Sticky Prices (κ)" pKey="kappa" min={0.01} max={0.3} step={0.01} />
                                <Slider label="IES (σ)" pKey="sigma" min={0.5} max={2.0} step={0.1} />
                                
                                <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 mt-6 flex items-center gap-2">
                                    <Landmark size={14} /> Central Bank
                                </h3>
                                <Slider label="Inflation Response (φ_π)" pKey="phi_pi" min={1.1} max={2.5} step={0.1} />
                                <Slider label="Smoothing (ρ)" pKey="rho_i" min={0.0} max={0.9} step={0.1} />
                            </div>
                        )}

                        {activeConfigTab === 'shocks' && (
                            <div className="animate-fadeIn">
                                <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 flex items-center gap-2">
                                    <PlayCircle size={14} /> Impulse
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
                                <div className="space-y-2 mb-6">
                                    <button 
                                        onClick={() => setParams(p => ({ ...p, shock_type: 'monetary' }))}
                                        className={`w-full text-left px-3 py-2 rounded text-xs border transition-all ${params.shock_type === 'monetary' ? 'bg-primary-900/20 border-primary-500 text-primary-400' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                                    >
                                        Monetary Policy Shock (v)
                                    </button>
                                    <button 
                                        onClick={() => setParams(p => ({ ...p, shock_type: 'productivity' }))}
                                        className={`w-full text-left px-3 py-2 rounded text-xs border transition-all ${params.shock_type === 'productivity' ? 'bg-primary-900/20 border-primary-500 text-primary-400' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                                    >
                                        Productivity Shock (a)
                                    </button>
                                    <button 
                                        onClick={() => setParams(p => ({ ...p, shock_type: 'fiscal' }))}
                                        className={`w-full text-left px-3 py-2 rounded text-xs border transition-all ${params.shock_type === 'fiscal' ? 'bg-primary-900/20 border-primary-500 text-primary-400' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                                    >
                                        Gov. Spending Shock (g)
                                    </button>
                                    {params.isFinancialFriction && (
                                        <button 
                                            onClick={() => setParams(p => ({ ...p, shock_type: 'spread' }))}
                                            className={`w-full text-left px-3 py-2 rounded text-xs border transition-all ${params.shock_type === 'spread' ? 'bg-primary-900/20 border-primary-500 text-primary-400' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                                        >
                                            Risk Premium Shock (s)
                                        </button>
                                    )}
                                </div>
                                <Slider label="Shock Persistence" pKey="rho_shock" min={0} max={0.95} step={0.05} />
                                <Slider label="Shock Magnitude" pKey="shock_size" min={0.1} max={2.0} step={0.1} />
                            </div>
                        )}
                    </div>
                </div>

                {/* DASHBOARD GRID */}
                <div className="col-span-12 lg:col-span-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 h-full overflow-y-auto">
                    
                    {/* Chart 1: Output & Consumption */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 min-h-[250px] flex flex-col">
                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Real Activity</h4>
                        <div className="flex-1">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={results}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                    <XAxis dataKey="t" hide />
                                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '10px' }} />
                                    <ReferenceLine y={0} stroke="#475569" />
                                    <Line type="monotone" dataKey="y" stroke={colors.y} strokeWidth={2} dot={false} name="Output (Y)" />
                                    <Line type="monotone" dataKey="c_s" stroke={colors.c_s} strokeWidth={1} dot={false} strokeDasharray="3 3" name="Cons. Savers" />
                                    <Line type="monotone" dataKey="c_h" stroke={colors.c_h} strokeWidth={1} dot={false} strokeDasharray="3 3" name="Cons. HtM" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Chart 2: Inflation & Rates */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 min-h-[250px] flex flex-col">
                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Nominal Side</h4>
                        <div className="flex-1">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={results}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                    <XAxis dataKey="t" hide />
                                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '10px' }} />
                                    <ReferenceLine y={0} stroke="#475569" />
                                    <Line type="monotone" dataKey="pi" stroke={colors.pi} strokeWidth={2} dot={false} name="Inflation" />
                                    <Line type="monotone" dataKey="i" stroke={colors.i} strokeWidth={2} dot={false} name="Nom. Rate" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Chart 3: Open Economy */}
                    {params.isOpenEconomy && (
                        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 min-h-[250px] flex flex-col">
                            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">External Sector</h4>
                            <div className="flex-1">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={results}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                        <XAxis dataKey="t" hide />
                                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '10px' }} />
                                        <ReferenceLine y={0} stroke="#475569" />
                                        <Line type="monotone" dataKey="nx" stroke={colors.nx} strokeWidth={2} dot={false} name="Net Exports" />
                                        <Line type="monotone" dataKey="q" stroke="#cbd5e1" strokeWidth={1} dot={false} strokeDasharray="5 5" name="Real Exch. Rate" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Chart 4: Financial Frictions */}
                    {params.isFinancialFriction && (
                        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 min-h-[250px] flex flex-col">
                            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Credit Markets</h4>
                            <div className="flex-1">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={results}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                        <XAxis dataKey="t" hide />
                                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '10px' }} />
                                        <ReferenceLine y={0} stroke="#475569" />
                                        <Line type="monotone" dataKey="spread" stroke={colors.spread} strokeWidth={2} dot={false} name="Credit Spread" />
                                        <Line type="monotone" dataKey="y" stroke={colors.y} strokeWidth={1} dot={false} strokeDasharray="5 5" name="Output" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                     {/* Chart 5: Fiscal */}
                     {params.isFiscalActive && (
                        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 min-h-[250px] flex flex-col">
                            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Fiscal Dynamics</h4>
                            <div className="flex-1">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={results}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                                        <XAxis dataKey="t" hide />
                                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '10px' }} />
                                        <ReferenceLine y={0} stroke="#475569" />
                                        <Line type="monotone" dataKey="b" stroke="#f472b6" strokeWidth={2} dot={false} name="Public Debt" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};