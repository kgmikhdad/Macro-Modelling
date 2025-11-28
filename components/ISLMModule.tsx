import React, { useState, useEffect, useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot, ZAxis } from 'recharts';
import { ISLMParams, ISLMResult } from '../types';
import { solveISLM } from '../utils/econometrics';
import { Sliders } from 'lucide-react';

export const ISLMModule: React.FC = () => {
    // Initial State - Textbook Standard Case
    const [params, setParams] = useState<ISLMParams>({
        c0: 50, c1: 0.6, t: 0.2, i0: 100, i1: 1500, g: 150,
        m: 200, p: 2, l0: 50, l1: 0.5, l2: 1000
    });

    const [result, setResult] = useState<ISLMResult | null>(null);

    // Reactive Solver
    useEffect(() => {
        const { eqY, eqR } = solveISLM(params);
        
        // Generate Curve Points for Visualization centered around Equilibrium
        const yStart = Math.max(0, eqY * 0.5);
        const yEnd = eqY * 1.5;
        const steps = 20;
        const stepSize = (yEnd - yStart) / steps;

        const isPoints = [];
        const lmPoints = [];

        for (let i = 0; i <= steps; i++) {
            const y = yStart + i * stepSize;
            
            // IS: r = (c0 + i0 + G - Y(1 - c1(1-t))) / i1
            const r_is = (params.c0 + params.i0 + params.g - y * (1 - params.c1 * (1 - params.t))) / params.i1;
            
            // LM: r = (l0 + l1*Y - M/P) / l2
            const r_lm = (params.l0 + params.l1 * y - params.m / params.p) / params.l2;

            if (r_is > -0.05 && r_is < 0.30) isPoints.push({ x: y, y: r_is });
            if (r_lm > -0.05 && r_lm < 0.30) lmPoints.push({ x: y, y: r_lm });
        }

        setResult({
            equilibriumY: eqY,
            equilibriumR: eqR,
            isCurve: isPoints,
            lmCurve: lmPoints
        });

    }, [params]);

    const updateParam = (key: keyof ISLMParams, val: number) => {
        setParams(prev => ({ ...prev, [key]: val }));
    };

    const SliderControl = ({ label, pKey, min, max, step }: { label: string, pKey: keyof ISLMParams, min: number, max: number, step: number }) => (
        <div className="mb-4">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>{label}</span>
                <span className="text-primary-400 font-mono">{params[pKey]}</span>
            </div>
            <input 
                type="range" 
                min={min} max={max} step={step}
                value={params[pKey]}
                onChange={(e) => updateParam(pKey, Number(e.target.value))}
                className="w-full accent-primary-600 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
        </div>
    );

    return (
        <div className="grid grid-cols-12 gap-6 h-full">
            {/* Sidebar Controls */}
            <div className="col-span-12 lg:col-span-3 space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 border-b border-slate-800 pb-2">Fiscal Policy (IS Shift)</h3>
                    <SliderControl label="Gov. Spending (G)" pKey="g" min={0} max={500} step={10} />
                    <SliderControl label="Taxes (T Rate)" pKey="t" min={0} max={0.9} step={0.01} />
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 border-b border-slate-800 pb-2">Monetary Policy (LM Shift)</h3>
                    <SliderControl label="Money Supply (M)" pKey="m" min={50} max={1000} step={10} />
                    <SliderControl label="Price Level (P)" pKey="p" min={0.5} max={5} step={0.1} />
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 border-b border-slate-800 pb-2">Behavioral Params</h3>
                    <SliderControl label="MPC (c1)" pKey="c1" min={0.1} max={0.95} step={0.05} />
                    <SliderControl label="Inv. Sensitivity (i1)" pKey="i1" min={100} max={3000} step={100} />
                </div>
            </div>

            {/* Main Graph */}
            <div className="col-span-12 lg:col-span-9">
                <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm h-[500px] flex flex-col">
                    <div className="flex justify-between items-start mb-6">
                        <h3 className="text-xl font-semibold">General Equilibrium Solution</h3>
                        <div className="flex gap-4 text-sm">
                            <div className="bg-slate-950 px-3 py-1 rounded border border-slate-800">
                                <span className="text-slate-500 mr-2">Output (Y*):</span>
                                <span className="text-white font-mono font-bold">{result?.equilibriumY.toFixed(2)}</span>
                            </div>
                            <div className="bg-slate-950 px-3 py-1 rounded border border-slate-800">
                                <span className="text-slate-500 mr-2">Rate (r*):</span>
                                <span className="text-white font-mono font-bold">{(result?.equilibriumR! * 100).toFixed(2)}%</span>
                            </div>
                        </div>
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                            <XAxis type="number" dataKey="x" name="Output" stroke="#94a3b8" label={{ value: 'Output (Y)', position: 'bottom', fill: '#94a3b8' }} domain={['auto', 'auto']} />
                            <YAxis type="number" dataKey="y" name="Interest Rate" stroke="#94a3b8" label={{ value: 'Interest Rate (r)', angle: -90, position: 'left', fill: '#94a3b8' }} tickFormatter={(val) => `${(val * 100).toFixed(1)}%`} domain={['auto', 'auto']} />
                            <Tooltip 
                                cursor={{ strokeDasharray: '3 3' }} 
                                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                                formatter={(value: number, name: string) => [name === 'Interest Rate' ? `${(value * 100).toFixed(2)}%` : value.toFixed(2), name]}
                            />
                            
                            {/* IS Curve */}
                            <Scatter name="IS Curve" data={result?.isCurve} fill="#ef4444" line={{ stroke: '#ef4444', strokeWidth: 3 }} shape={() => null} />
                            
                            {/* LM Curve */}
                            <Scatter name="LM Curve" data={result?.lmCurve} fill="#3b82f6" line={{ stroke: '#3b82f6', strokeWidth: 3 }} shape={() => null} />

                            {/* Equilibrium Point */}
                            {result && (
                                <ReferenceDot 
                                    x={result.equilibriumY} 
                                    y={result.equilibriumR} 
                                    r={8} 
                                    fill="#fbbf24" 
                                    stroke="#fff"
                                    strokeWidth={2}
                                />
                            )}
                        </ScatterChart>
                    </ResponsiveContainer>
                </div>
                
                <div className="mt-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700 text-sm text-slate-300">
                    <p>
                        <strong>Theoretical Insight:</strong> The intersection represents the unique combination of real output ($Y$) and interest rate ($r$) where both the goods market (IS) and money market (LM) clear simultaneously. Adjusting $G$ illustrates the "Crowding Out" effect where higher government spending raises rates, potentially dampening private investment.
                    </p>
                </div>
            </div>
        </div>
    );
};