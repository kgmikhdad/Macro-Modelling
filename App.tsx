import React, { useState } from 'react';
import { LayoutDashboard, Activity, Database, Settings, Menu, Users } from 'lucide-react';
import { DataModule } from './components/DataModule';
import { ISLMModule } from './components/ISLMModule';
import { RBCModule } from './components/RBCModule';
import { HANKModule } from './components/HANKModule';
import { CalibrationStats } from './types';

const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'data' | 'islm' | 'rbc' | 'hank'>('data');
    const [calibrationStats, setCalibrationStats] = useState<CalibrationStats | null>(null);

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-primary-500/30">
            {/* Navbar */}
            <nav className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md fixed top-0 w-full z-50 flex items-center px-6 justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Activity size={18} className="text-white" />
                    </div>
                    <span className="font-bold text-lg tracking-tight text-white">MacroLab<span className="text-primary-500">.ai</span></span>
                </div>
                <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
                    <span className="hover:text-white cursor-pointer transition-colors">Documentation</span>
                    <span className="hover:text-white cursor-pointer transition-colors">API Reference</span>
                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
                        <span className="text-xs font-bold text-slate-300">EP</span>
                    </div>
                </div>
            </nav>

            {/* Main Layout */}
            <div className="pt-16 flex h-screen overflow-hidden">
                {/* Sidebar Navigation */}
                <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:flex flex-col py-6 px-3">
                    <div className="space-y-1">
                        <button 
                            onClick={() => setActiveTab('data')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'data' ? 'bg-primary-600/10 text-primary-400 border border-primary-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        >
                            <Database size={18} />
                            Data Engineering
                        </button>
                        <button 
                            onClick={() => setActiveTab('islm')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'islm' ? 'bg-primary-600/10 text-primary-400 border border-primary-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        >
                            <LayoutDashboard size={18} />
                            Static Equilibrium (IS-LM)
                        </button>
                        <button 
                            onClick={() => setActiveTab('rbc')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'rbc' ? 'bg-primary-600/10 text-primary-400 border border-primary-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        >
                            <Settings size={18} />
                            Dynamic RBC Model
                        </button>
                        <button 
                            onClick={() => setActiveTab('hank')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === 'hank' ? 'bg-primary-600/10 text-primary-400 border border-primary-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        >
                            <Users size={18} />
                            Heterogeneous (HANK)
                        </button>
                    </div>

                    <div className="mt-auto p-4 bg-slate-950 rounded-xl border border-slate-800">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">System Status</h4>
                        <div className="flex items-center gap-2 text-xs text-green-400">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                            Solvers Ready
                        </div>
                        <div className="flex items-center gap-2 text-xs text-blue-400 mt-1">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            v2.2.0 Beta
                        </div>
                        {calibrationStats && (
                            <div className="mt-2 pt-2 border-t border-slate-800">
                                <span className="text-[10px] text-primary-400">Calibration Data Loaded</span>
                                <div className="text-[9px] text-slate-500 flex justify-between mt-1">
                                    <span>ρ: {calibrationStats.persistence}</span>
                                    <span>σ: {calibrationStats.volatility}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Content Area */}
                <main className="flex-1 overflow-auto bg-slate-950 p-6 md:p-8">
                    <header className="mb-8">
                        <h1 className="text-2xl font-bold text-white mb-2">
                            {activeTab === 'data' && 'Econometric Data Processor'}
                            {activeTab === 'islm' && 'General Equilibrium Simulator'}
                            {activeTab === 'rbc' && 'Neoclassical Growth Calibration'}
                            {activeTab === 'hank' && 'Heterogeneous Agent New Keynesian Model'}
                        </h1>
                        <p className="text-slate-400 text-sm max-w-2xl">
                            {activeTab === 'data' && 'Ingest raw time-series, perform structural break detection, and apply Hodrick-Prescott filtering for trend-cycle decomposition.'}
                            {activeTab === 'islm' && 'Analyze short-run macroeconomic fluctuations via the interaction of goods and money markets. Visualize regime shifts in real-time.'}
                            {activeTab === 'rbc' && 'Calibrate deep structural parameters to derive steady-state ratios for long-run economic planning.'}
                            {activeTab === 'hank' && 'Investigate how wealth inequality and hand-to-mouth consumers amplify monetary policy shocks using a TANK framework.'}
                        </p>
                    </header>

                    <div className="min-h-[600px]">
                        {activeTab === 'data' && <DataModule onCalibrate={setCalibrationStats} />}
                        {activeTab === 'islm' && <ISLMModule />}
                        {activeTab === 'rbc' && <RBCModule calibrationStats={calibrationStats} />}
                        {activeTab === 'hank' && <HANKModule calibrationStats={calibrationStats} />}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default App;