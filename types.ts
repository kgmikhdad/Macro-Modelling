
// Data Engineering Types
export interface TimeSeriesData {
    date: string;
    value: number;
    trend?: number;
    cycle?: number;
}

export interface Dataset {
    name: string;
    data: TimeSeriesData[];
}

export enum FilterFrequency {
    ANNUAL = 6.25,
    QUARTERLY = 1600,
    MONTHLY = 129600
}

export type FilterMethod = 'HP' | 'Hamilton';

export interface StationarityResult {
    test: 'ADF' | 'KPSS';
    statistic: number;
    pValue: number;
    isStationary: boolean;
    message: string;
}

export interface BreakPointResult {
    index: number;
    date: string;
    fStat: number;
    isSignificant: boolean;
    preMean: number;
    postMean: number;
}

export interface CalibrationStats {
    persistence: number; // AR(1) coefficient (rho)
    volatility: number;  // Standard deviation (sigma)
    mean: number;        // Mean
}

// DBnomics Types
export interface DBnomicsProvider {
    code: string;
    name: string;
    website?: string;
    region?: string;
}

export interface DBnomicsDataset {
    code: string;
    name: string;
    nb_series?: number;
}

export interface DBnomicsSearchResult {
    id: string; // provider/dataset/series
    provider_code: string;
    dataset_code: string;
    series_code: string;
    series_name: string;
    provider_name: string;
    frequency?: string;
}

// IS-LM Types
export interface ISLMParams {
    // Goods Market (IS)
    c0: number; // Autonomous consumption
    c1: number; // MPC
    t: number;  // Tax rate
    i0: number; // Autonomous investment
    i1: number; // Interest sensitivity of investment
    g: number;  // Govt spending

    // Money Market (LM)
    m: number;  // Nominal Money Supply
    p: number;  // Price Level
    l0: number; // Autonomous liquidity
    l1: number; // Income sensitivity of demand
    l2: number; // Interest sensitivity of demand
}

export interface ISLMResult {
    equilibriumY: number;
    equilibriumR: number;
    isCurve: { y: number; r: number }[];
    lmCurve: { y: number; r: number }[];
}

// RBC Types
export interface RBCParams {
    beta: number;  // Discount factor
    alpha: number; // Capital share
    delta: number; // Depreciation rate
    techGrowth: number; // A (Technology level)
    frisch: number; // Frisch Elasticity of Labor Supply
    persistence: number; // Shock persistence (rho)
    shockSize: number; // Standard deviation of shock
}

export interface IRFPoint {
    t: number;
    output: number;
    consumption: number;
    investment: number;
    capital: number;
    labor: number;
    technology: number;
}

export interface RBCResult {
    // Steady State
    r_ss: number;
    w_ss: number;
    k_l_ratio: number;
    i_y_ratio: number;
    c_y_ratio: number;
    k_y_ratio: number;
    
    // Golden Rule Analysis
    golden_k_y: number;
    golden_s: number; // Saving rate at golden rule
    is_dynamic_efficient: boolean;

    // Dynamics
    irf: IRFPoint[];
}

// EXTENDED HANK / TANK Types
export interface ExtendedHANKParams {
    // Household Heterogeneity
    lambda: number; // Fraction of Hand-to-Mouth (HtM) agents
    sigma: number;  // Intertemporal Elasticity of Substitution (Savers)
    chi: number;    // Inverse Frisch Elasticity
    
    // Production & Pricing
    kappa: number;  // Phillips Curve Slope (Price Stickiness)
    beta: number;   // Discount Factor
    
    // Monetary Policy
    phi_pi: number; // Taylor Rule Inflation
    phi_y: number;  // Taylor Rule Output
    rho_i: number;  // Interest Rate Smoothing

    // Open Economy
    isOpenEconomy: boolean;
    alpha_open: number; // Import share
    eta_trade: number;  // Trade elasticity

    // Fiscal Authority
    isFiscalActive: boolean;
    phi_t: number;      // Tax response to debt
    gamma_g: number;    // Gov Spending share of GDP
    
    // Financial Friction
    isFinancialFriction: boolean;
    nu: number;         // Financial Accelerator elasticity

    // Shocks
    shock_type: 'monetary' | 'productivity' | 'fiscal' | 'spread';
    shock_size: number;
    rho_shock: number;
}

export interface ExtendedHANKResult {
    t: number;
    y: number;    // Output
    pi: number;   // Inflation
    i: number;    // Nom Rate
    c_s: number;  // Saver Consumption
    c_h: number;  // HtM Consumption
    nx: number;   // Net Exports
    q: number;    // Real Exchange Rate
    b: number;    // Public Debt
    spread: number; // Credit Spread
}
