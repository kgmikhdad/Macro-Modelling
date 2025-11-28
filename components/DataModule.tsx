
import React, { useState, useEffect } from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Upload, RefreshCw, Activity, AlertCircle, TrendingUp, Scissors, Microscope, Download, FileDown, Radio, Globe, Search, Loader2, XCircle, ChevronRight, Database } from 'lucide-react';
import { hpFilter, hamiltonFilter, checkStationarity, checkKPSS, detectStructuralBreak, calculateMoments } from '../utils/econometrics';
import { fetchProviders, fetchDatasets, fetchSeriesInDataset, fetchDBnomicsSeriesData } from '../utils/dbnomics';
import { StationarityResult, BreakPointResult, FilterMethod, CalibrationStats, DBnomicsSearchResult, DBnomicsProvider, DBnomicsDataset } from '../types';

interface DataModuleProps {
    onCalibrate?: (stats: CalibrationStats) => void;
}

export const DataModule: React.FC<DataModuleProps> = ({ onCalibrate }) => {
    // Data State
    const [rawData, setRawData] = useState<any[]>([]);
    const [selectedColumn, setSelectedColumn] = useState<string>("");
    
    // Processing State
    const [processedData, setProcessedData] = useState<any[]>([]);
    const [transformLog, setTransformLog] = useState<boolean>(false);
    const [transformDiff, setTransformDiff] = useState<boolean>(false);

    // Filter State
    const [filterMethod, setFilterMethod] = useState<FilterMethod>('HP');
    const [lambda, setLambda] = useState<number>(1600); // For HP
    const [hamiltonH, setHamiltonH] = useState<number>(8); // For Hamilton

    // Analysis State
    const [adfStats, setAdfStats] = useState<StationarityResult | null>(null);
    const [kpssStats, setKpssStats] = useState<StationarityResult | null>(null);
    const [breakPoint, setBreakPoint] = useState<BreakPointResult | null>(null);
    
    // Derived calibration stats (local)
    const [localMoments, setLocalMoments] = useState<CalibrationStats | null>(null);

    // DBnomics State
    const [sourceMode, setSourceMode] = useState<'upload' | 'dbnomics'>('upload');
    const [providers, setProviders] = useState<DBnomicsProvider[]>([]);
    const [selectedProvider, setSelectedProvider] = useState<string>('');
    const [datasets, setDatasets] = useState<DBnomicsDataset[]>([]);
    const [selectedDataset, setSelectedDataset] = useState<string>('');
    const [seriesList, setSeriesList] = useState<DBnomicsSearchResult[]>([]);
    const [seriesFilter, setSeriesFilter] = useState<string>('');
    
    const [loadingProviders, setLoadingProviders] = useState(false);
    const [loadingDatasets, setLoadingDatasets] = useState(false);
    const [loadingSeriesList, setLoadingSeriesList] = useState(false);
    const [loadingData, setLoadingData] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // 1. Initial Demo Data
    useEffect(() => {
        const generateDemoData = () => {
            const data = [];
            let val = 100;
            for (let i = 0; i < 120; i++) {
                // Structural break at t=80
                const drift = i > 80 ? 1.01 : 1.005;
                const shock = i === 80 ? 10 : 0;
                
                val = (val + shock) * drift + (Math.random() - 0.5) * 2;
                const cycle = Math.sin(i / 5) * 2;
                data.push({
                    date: `2020-M${i + 1}`,
                    raw_val: val + cycle,
                });
            }
            return data;
        };
        const demo = generateDemoData();
        setRawData(demo);
        setSelectedColumn("raw_val");
    }, []);

    // Load Providers on Mount
    useEffect(() => {
        if (sourceMode === 'dbnomics' && providers.length === 0) {
            setLoadingProviders(true);
            setErrorMsg(null);
            fetchProviders()
                .then(setProviders)
                .catch(e => setErrorMsg(e.message))
                .finally(() => setLoadingProviders(false));
        }
    }, [sourceMode]);

    // Load Datasets when Provider Selected
    useEffect(() => {
        if (selectedProvider) {
            setLoadingDatasets(true);
            setDatasets([]);
            setSelectedDataset('');
            setSeriesList([]);
            setErrorMsg(null);
            
            fetchDatasets(selectedProvider)
                .then(data => {
                    setDatasets(data);
                    if (data.length === 0) setErrorMsg("No datasets found for this provider.");
                })
                .catch(e => setErrorMsg(e.message))
                .finally(() => setLoadingDatasets(false));
        }
    }, [selectedProvider]);

    // Load Series when Dataset Selected
    useEffect(() => {
        if (selectedProvider && selectedDataset) {
            loadSeriesInDataset();
        }
    }, [selectedDataset]);

    const loadSeriesInDataset = () => {
        if (!selectedProvider || !selectedDataset) return;
        setLoadingSeriesList(true);
        setErrorMsg(null);
        
        fetchSeriesInDataset(selectedProvider, selectedDataset, seriesFilter)
            .then(data => {
                setSeriesList(data);
                if (data.length === 0) setErrorMsg("No series matched the criteria.");
            })
            .catch(e => setErrorMsg(e.message))
            .finally(() => setLoadingSeriesList(false));
    };

    // 2. Main Processing Pipeline
    useEffect(() => {
        if (rawData.length > 0 && selectedColumn) {
            
            // A. Extract Series
            let series = rawData.map(d => {
                const val = d[selectedColumn];
                return typeof val === 'string' ? parseFloat(val.replace(/,/g, '')) : Number(val);
            }).filter(val => !isNaN(val));

            // B. Apply Transformations
            if (transformLog) {
                series = series.map(v => v > 0 ? Math.log(v) : 0);
            }
            if (transformDiff) {
                const diffed = [];
                for (let i = 1; i < series.length; i++) {
                    diffed.push(series[i] - series[i-1]);
                }
                series = diffed;
            }

            if (series.length < 10) return;

            // C. Apply Filter
            let trend: (number|null)[] = [];
            let cycle: (number|null)[] = [];

            if (filterMethod === 'HP') {
                const res = hpFilter(series, lambda);
                trend = res.trend;
                cycle = res.cycle;
            } else {
                const res = hamiltonFilter(series, hamiltonH, 4);
                trend = res.trend;
                cycle = res.cycle;
            }

            // D. Run Tests
            setAdfStats(checkStationarity(series));
            setKpssStats(checkKPSS(series));
            
            // Only run break detection if not differenced (usually breaks are in levels or growth rates)
            // Passing dates for reference
            const dates = rawData.slice(rawData.length - series.length).map(d => d.date || d[Object.keys(d)[0]]);
            setBreakPoint(detectStructuralBreak(series, dates));
            
            // Calc Moments on the Cycle component (robust to trends)
            const cleanCycle = cycle.filter(c => c !== null && !isNaN(c)) as number[];
            setLocalMoments(calculateMoments(cleanCycle));

            // E. Reconstruct Data for Charting
            // Align by taking the last N elements to match differenced length
            const alignmentOffset = rawData.length - series.length;
            
            const combined = series.map((val, i) => {
                const originalIndex = i + alignmentOffset;
                const rawRow = rawData[originalIndex];
                
                return {
                    date: rawRow.date || rawRow[Object.keys(rawRow)[0]],
                    value: val,
                    trend: trend[i],
                    cycle: cycle[i]
                };
            });
            
            setProcessedData(combined);
        }
    }, [rawData, selectedColumn, transformLog, transformDiff, filterMethod, lambda, hamiltonH]);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        setErrorMsg(null);
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const text = evt.target?.result as string;
                const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
                if (lines.length < 2) {
                    setErrorMsg("File is empty or invalid format");
                    return;
                }

                const parseLine = (line: string) => {
                    const res = [];
                    let current = '';
                    let inQuote = false;
                    for (let i = 0; i < line.length; i++) {
                        const char = line[i];
                        if (char === '"') inQuote = !inQuote;
                        else if (char === ',' && !inQuote) {
                            res.push(current.trim().replace(/^"|"$/g, ''));
                            current = '';
                        } else current += char;
                    }
                    res.push(current.trim().replace(/^"|"$/g, ''));
                    return res;
                };

                const headers = parseLine(lines[0]);
                const data = lines.slice(1).map(line => {
                    const values = parseLine(line);
                    const obj: any = {};
                    headers.forEach((h, i) => obj[h] = values[i]);
                    if (headers.length > 0) obj['date'] = values[0]; 
                    return obj;
                });

                setRawData(data);
                if (headers.length > 1) setSelectedColumn(headers[1]);
            };
            reader.readAsText(file);
        }
    };

    const handleDownload = () => {
        if (processedData.length === 0) return;

        // Define CSV headers
        const headers = ['date', 'transformed_value', 'trend_component', 'cyclical_component'];
        
        if (breakPoint?.isSignificant) {
            headers.push('structural_break_flag');
        }

        const csvContent = [
            headers.join(','),
            ...processedData.map(row => {
                const rowData = [
                    row.date,
                    typeof row.value === 'number' ? row.value.toFixed(6) : row.value,
                    typeof row.trend === 'number' ? row.trend.toFixed(6) : '',
                    typeof row.cycle === 'number' ? row.cycle.toFixed(6) : ''
                ];
                
                if (breakPoint?.isSignificant) {
                    // Mark the specific date where break was detected
                    rowData.push(row.date === breakPoint.date ? '1' : '0');
                }
                
                return rowData.join(',');
            })
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `macrolab_export_${selectedColumn}_${filterMethod.toLowerCase()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleBroadcast = () => {
        if (localMoments && onCalibrate) {
            onCalibrate(localMoments);
        }
    };

    const importDBSeries = async (item: DBnomicsSearchResult) => {
        setLoadingData(true);
        setErrorMsg(null);
        try {
            const data = await fetchDBnomicsSeriesData(item.provider_code, item.dataset_code, item.series_code);
            
            if (data.length === 0) {
                throw new Error("API returned no observations for this series");
            }

            setRawData(data);
            setSelectedColumn('value');
            setTransformLog(false);
            setTransformDiff(false);
        } catch (e: any) {
            console.error(e);
            setErrorMsg(e.message || "Failed to fetch series data");
        } finally {
            setLoadingData(false);
        }
    };

    return (
        <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-12 gap-6">
                
                {/* LEFT COLUMN: CONTROLS */}
                <div className="col-span-12 lg:col-span-3 space-y-6">
                    
                    {/* 1. Data Source Config */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4 flex items-center gap-2">
                            <Upload size={14} /> Data Source
                        </h3>

                        {/* Source Toggle */}
                        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 mb-4">
                            <button onClick={() => { setSourceMode('upload'); setErrorMsg(null); }} className={`flex-1 py-1.5 text-xs font-medium rounded ${sourceMode === 'upload' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>Upload</button>
                            <button onClick={() => { setSourceMode('dbnomics'); setErrorMsg(null); }} className={`flex-1 py-1.5 text-xs font-medium rounded ${sourceMode === 'dbnomics' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>DBnomics</button>
                        </div>
                        
                        {sourceMode === 'upload' ? (
                            <>
                                <input type="file" accept=".csv" onChange={handleFileUpload} className="block w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-primary-600 file:text-white mb-3" />
                                <select 
                                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm focus:ring-1 focus:ring-primary-500 outline-none"
                                    value={selectedColumn}
                                    onChange={(e) => setSelectedColumn(e.target.value)}
                                >
                                    {rawData.length > 0 && Object.keys(rawData[0]).filter(k => k !== 'date').map(k => (
                                        <option key={k} value={k}>{k}</option>
                                    ))}
                                </select>
                            </>
                        ) : (
                            <div className="space-y-3">
                                {/* STEP 1: Provider */}
                                <div className="space-y-1">
                                    <label className="text-[10px] text-slate-400 uppercase font-bold">1. Provider</label>
                                    <select 
                                        className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white focus:outline-none focus:border-primary-500"
                                        value={selectedProvider}
                                        onChange={(e) => setSelectedProvider(e.target.value)}
                                        disabled={loadingProviders}
                                    >
                                        <option value="">Select Provider...</option>
                                        {providers.map(p => (
                                            <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
                                        ))}
                                    </select>
                                    {loadingProviders && <p className="text-[9px] text-slate-500 animate-pulse">Loading providers...</p>}
                                </div>

                                {/* STEP 2: Dataset */}
                                <div className="space-y-1">
                                    <label className="text-[10px] text-slate-400 uppercase font-bold">2. Dataset</label>
                                    <select 
                                        className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white focus:outline-none focus:border-primary-500"
                                        value={selectedDataset}
                                        onChange={(e) => setSelectedDataset(e.target.value)}
                                        disabled={!selectedProvider || loadingDatasets}
                                    >
                                        {loadingDatasets ? (
                                            <option>Loading Datasets...</option>
                                        ) : (
                                            <>
                                                <option value="">Select Dataset...</option>
                                                {datasets.map(d => (
                                                    <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
                                                ))}
                                            </>
                                        )}
                                    </select>
                                </div>

                                {/* STEP 3: Series Filter */}
                                {selectedDataset && (
                                    <div className="space-y-2 pt-2 border-t border-slate-800">
                                        <label className="text-[10px] text-slate-400 uppercase font-bold">3. Find Series</label>
                                        <div className="flex gap-1">
                                            <input 
                                                type="text" 
                                                placeholder="Filter (e.g. GDP)..." 
                                                className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                                                value={seriesFilter}
                                                onChange={(e) => setSeriesFilter(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && loadSeriesInDataset()}
                                            />
                                            <button onClick={loadSeriesInDataset} className="bg-slate-800 p-1.5 rounded text-white hover:bg-slate-700">
                                                <Search size={14} />
                                            </button>
                                        </div>

                                        <div className="max-h-[150px] overflow-y-auto custom-scrollbar space-y-1">
                                            {loadingSeriesList ? (
                                                <div className="text-center py-4"><Loader2 size={16} className="animate-spin mx-auto text-primary-500" /></div>
                                            ) : seriesList.length > 0 ? (
                                                seriesList.map(item => (
                                                    <div 
                                                        key={item.id} 
                                                        className="p-2 bg-slate-950 border border-slate-800 rounded hover:bg-slate-800 cursor-pointer group" 
                                                        onClick={() => importDBSeries(item)}
                                                    >
                                                        <div className="flex justify-between items-start">
                                                            <p className="text-[10px] text-primary-400 font-bold truncate pr-2">{item.series_code}</p>
                                                            <span className="text-[9px] text-slate-600 bg-slate-900 px-1 rounded">{item.frequency || '?'}</span>
                                                        </div>
                                                        <p className="text-[10px] text-slate-300 line-clamp-2" title={item.series_name}>{item.series_name}</p>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-[10px] text-slate-500 text-center py-2">No series found.</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                                
                                {errorMsg && (
                                    <div className="p-2 bg-red-900/20 border border-red-900/50 rounded flex items-start gap-2">
                                        <XCircle size={12} className="text-red-400 mt-0.5 min-w-[12px]" />
                                        <p className="text-[10px] text-red-300 break-words leading-tight">{errorMsg}</p>
                                    </div>
                                )}

                                {loadingData && <p className="text-xs text-blue-400 text-center animate-pulse">Downloading Data...</p>}
                            </div>
                        )}
                    </div>

                    {/* 2. Transformations */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4 flex items-center gap-2">
                            <RefreshCw size={14} /> Transformations
                        </h3>
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 p-2 rounded bg-slate-950 border border-slate-800 cursor-pointer hover:bg-slate-800 transition">
                                <input type="checkbox" checked={transformLog} onChange={(e) => setTransformLog(e.target.checked)} className="accent-primary-500 rounded" />
                                <span className="text-sm">Logarithm (ln)</span>
                            </label>
                            <label className="flex items-center gap-2 p-2 rounded bg-slate-950 border border-slate-800 cursor-pointer hover:bg-slate-800 transition">
                                <input type="checkbox" checked={transformDiff} onChange={(e) => setTransformDiff(e.target.checked)} className="accent-primary-500 rounded" />
                                <span className="text-sm">First Difference (Δ)</span>
                            </label>
                            {transformLog && transformDiff && (
                                <p className="text-[10px] text-green-400 mt-1 pl-1">Interpreted as approx. Growth Rate %</p>
                            )}
                        </div>
                    </div>

                    {/* 3. Filtering */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
                        <h3 className="text-xs font-semibold text-slate-400 uppercase mb-4 flex items-center gap-2">
                            <TrendingUp size={14} /> Filter Method
                        </h3>
                        
                        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 mb-4">
                            <button onClick={() => setFilterMethod('HP')} className={`flex-1 py-1.5 text-xs font-medium rounded ${filterMethod === 'HP' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>HP</button>
                            <button onClick={() => setFilterMethod('Hamilton')} className={`flex-1 py-1.5 text-xs font-medium rounded ${filterMethod === 'Hamilton' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>Hamilton</button>
                        </div>

                        {filterMethod === 'HP' ? (
                            <div>
                                <label className="text-xs text-slate-400 flex justify-between mb-1">
                                    <span>Lambda (Smoothing)</span>
                                    <span className="text-primary-500">{lambda}</span>
                                </label>
                                <input type="range" min="6.25" max="129600" step="100" value={lambda} onChange={(e) => setLambda(Number(e.target.value))} className="w-full accent-primary-600" />
                                <div className="flex justify-between text-[10px] text-slate-600 mt-1"><span>Ann</span><span>Qtr</span><span>Mth</span></div>
                            </div>
                        ) : (
                            <div>
                                <label className="text-xs text-slate-400 flex justify-between mb-1">
                                    <span>Lookback Horizon (h)</span>
                                    <span className="text-primary-500">{hamiltonH}</span>
                                </label>
                                <input type="range" min="4" max="24" step="1" value={hamiltonH} onChange={(e) => setHamiltonH(Number(e.target.value))} className="w-full accent-primary-600" />
                                <p className="text-[10px] text-slate-500 mt-2">Standard: 8 for Quarterly, 24 for Monthly.</p>
                            </div>
                        )}
                    </div>

                    {/* 4. Calibration & Export */}
                    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm space-y-4">
                        <div>
                            <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-2">
                                <Radio size={14} /> Calibration Bridge
                            </h3>
                            {localMoments ? (
                                <div className="space-y-2">
                                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px]">
                                        <div className="flex justify-between">
                                            <span className="text-slate-400">Persistence (ρ):</span>
                                            <span className="text-white">{localMoments.persistence}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-400">Volatility (σ):</span>
                                            <span className="text-white">{localMoments.volatility}</span>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={handleBroadcast}
                                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium py-1.5 rounded transition-colors"
                                    >
                                        Broadcast to Models
                                    </button>
                                </div>
                            ) : (
                                <p className="text-[10px] text-slate-500 italic">Filter data to estimate parameters.</p>
                            )}
                        </div>

                        <div>
                            <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-2">
                                <FileDown size={14} /> Export
                            </h3>
                            <button 
                                onClick={handleDownload}
                                disabled={processedData.length === 0}
                                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium py-2 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <Download size={14} />
                                Download Data (.csv)
                            </button>
                        </div>
                    </div>

                </div>

                {/* RIGHT COLUMN: CHARTS & STATS */}
                <div className="col-span-12 lg:col-span-9 space-y-6">
                    
                    {/* Main Chart */}
                    <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm h-[400px]">
                        <div className="flex justify-between items-center mb-4">
                            <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold">Trend-Cycle Decomposition</h3>
                                {sourceMode === 'dbnomics' && selectedColumn === 'value' && (
                                    <span className="text-xs bg-primary-900/30 text-primary-400 px-2 py-0.5 rounded border border-primary-500/20">DBnomics Series</span>
                                )}
                            </div>
                            {breakPoint?.isSignificant && (
                                <div className="flex items-center gap-2 bg-red-900/20 text-red-400 px-3 py-1 rounded-full text-xs border border-red-900/30">
                                    <Scissors size={12} />
                                    Break Detected: {breakPoint.date}
                                </div>
                            )}
                        </div>
                        <ResponsiveContainer width="100%" height="90%">
                            <ComposedChart data={processedData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} domain={['auto', 'auto']} />
                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                                <Legend />
                                <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} name="Transformed Series" />
                                <Line type="monotone" dataKey="trend" stroke="#f59e0b" strokeWidth={2} dot={false} strokeDasharray="5 5" name={`${filterMethod} Trend`} />
                                {breakPoint?.isSignificant && (
                                    <ReferenceLine x={breakPoint.date} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "Break", fill: "red", fontSize: 10 }} />
                                )}
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Lower Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        
                        {/* Cyclical Chart */}
                        <div className="col-span-1 md:col-span-2 bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm h-[280px]">
                            <h3 className="text-sm font-semibold text-slate-400 uppercase mb-4">Cyclical Component</h3>
                            <ResponsiveContainer width="100%" height="85%">
                                <ComposedChart data={processedData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                                    <XAxis dataKey="date" hide />
                                    <YAxis stroke="#94a3b8" fontSize={12} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                                    <Area type="monotone" dataKey="cycle" fill="#10b981" stroke="#10b981" fillOpacity={0.2} />
                                    <Line type="monotone" dataKey="cycle" stroke="#10b981" strokeWidth={1} dot={false} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Diagnostics Panel */}
                        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm flex flex-col gap-4 overflow-y-auto max-h-[280px]">
                            <h3 className="text-sm font-semibold text-slate-400 uppercase flex items-center gap-2">
                                <Microscope size={14} /> Diagnostics
                            </h3>
                            
                            {/* ADF */}
                            {adfStats && (
                                <div className="bg-slate-950 p-3 rounded border border-slate-800">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-bold text-slate-300">ADF Test</span>
                                        <span className={`text-xs font-bold ${adfStats.isStationary ? 'text-green-500' : 'text-red-500'}`}>
                                            {adfStats.isStationary ? 'Stationary' : 'Unit Root'}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500">p-value: {adfStats.pValue}</p>
                                </div>
                            )}

                            {/* KPSS */}
                            {kpssStats && (
                                <div className="bg-slate-950 p-3 rounded border border-slate-800">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-bold text-slate-300">KPSS Test</span>
                                        <span className={`text-xs font-bold ${kpssStats.isStationary ? 'text-green-500' : 'text-red-500'}`}>
                                            {kpssStats.isStationary ? 'Stationary' : 'Non-Stationary'}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500">Stat: {kpssStats.statistic.toFixed(3)}</p>
                                </div>
                            )}

                            {/* Break */}
                            {breakPoint && (
                                <div className="bg-slate-950 p-3 rounded border border-slate-800">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-bold text-slate-300">Structure</span>
                                        <span className={`text-xs font-bold ${breakPoint.isSignificant ? 'text-red-500' : 'text-green-500'}`}>
                                            {breakPoint.isSignificant ? 'Break Found' : 'Stable'}
                                        </span>
                                    </div>
                                    {breakPoint.isSignificant && (
                                        <div className="mt-2 text-[10px] text-slate-400 space-y-1">
                                            <p>Date: {breakPoint.date}</p>
                                            <p>Pre-Mean: {breakPoint.preMean.toFixed(2)}</p>
                                            <p>Post-Mean: {breakPoint.postMean.toFixed(2)}</p>
                                            <p>Chow F-Stat: {breakPoint.fStat.toFixed(2)}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
