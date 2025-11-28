
import { DBnomicsProvider, DBnomicsDataset, DBnomicsSearchResult } from '../types';

const BASE_URL = 'https://api.db.nomics.world/v22';

/**
 * Fetch list of all providers
 */
export const fetchProviders = async (): Promise<DBnomicsProvider[]> => {
    // We keep try-catch here for the initial load, but log better errors
    try {
        const response = await fetch(`${BASE_URL}/providers?limit=500`);
        if (!response.ok) throw new Error("Failed to fetch providers");
        const json = await response.json();
        
        if (!json.providers || !json.providers.docs) {
            throw new Error("Invalid API response format for providers");
        }

        return json.providers.docs.map((p: any) => ({
            code: p.code,
            name: p.name,
            website: p.website,
            region: p.region
        }));
    } catch (error) {
        console.error("DBnomics providers error:", error);
        throw error; // Propagate to UI
    }
};

/**
 * Fetch datasets for a specific provider
 */
export const fetchDatasets = async (providerCode: string): Promise<DBnomicsDataset[]> => {
    // Let errors bubble up to the component
    const response = await fetch(`${BASE_URL}/datasets?provider_code=${encodeURIComponent(providerCode)}&limit=500`);
    
    if (!response.ok) {
        throw new Error(`API Error ${response.status}: Failed to fetch datasets for ${providerCode}`);
    }
    
    const json = await response.json();

    if (!json.datasets || !json.datasets.docs) {
        // Some providers might validly have 0 datasets, but if 'datasets' key is missing, it's an error
        if (json.message) throw new Error(json.message);
        return [];
    }

    return json.datasets.docs.map((d: any) => ({
        code: d.code,
        name: d.name,
        nb_series: d.nb_series
    }));
};

/**
 * Fetch series list for a specific dataset
 * Supports optional text filter to find series within the dataset
 */
export const fetchSeriesInDataset = async (providerCode: string, datasetCode: string, query: string = ""): Promise<DBnomicsSearchResult[]> => {
    // q param works better when scoped than global search, but we rely on series endpoint
    let url = `${BASE_URL}/series?provider_code=${encodeURIComponent(providerCode)}&dataset_code=${encodeURIComponent(datasetCode)}&limit=50`;
    
    // DBnomics text search on specific datasets can sometimes be finicky with 'q', 
    // but we include it if provided.
    if (query.trim().length > 0) {
        url += `&q=${encodeURIComponent(query)}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error(`API Error ${response.status}: Failed to fetch series list`);
    }
    
    const json = await response.json();
    
    if (!json.series || !json.series.docs) {
         if (json.message) throw new Error(json.message);
         return [];
    }

    return json.series.docs.map((doc: any) => ({
        id: `${doc.provider_code}/${doc.dataset_code}/${doc.series_code}`,
        provider_code: doc.provider_code,
        dataset_code: doc.dataset_code,
        series_code: doc.series_code,
        series_name: doc.series_name,
        provider_name: doc.provider_name,
        frequency: doc.frequency
    }));
};

/**
 * Fetch specific series data
 */
export const fetchDBnomicsSeriesData = async (provider: string, dataset: string, series: string): Promise<any[]> => {
    try {
        // Construct the series ID (provider/dataset/series)
        const seriesId = `${provider}/${dataset}/${series}`;
        
        // Use series_ids param which is more robust than path-based retrieval for complex codes
        const url = `${BASE_URL}/series?series_ids=${encodeURIComponent(seriesId)}&observations=1`;
        
        const response = await fetch(url);

        if (!response.ok) {
            let errorDetails = `${response.status} ${response.statusText}`;
            try {
                const errJson = await response.json();
                if (errJson.message) errorDetails = errJson.message;
            } catch (e) {
                // Ignore parsing error
            }
            throw new Error(`DBnomics Fetch Error: ${errorDetails}`);
        }

        const json = await response.json();

        // Validate response structure
        if (!json.series || !json.series.docs || json.series.docs.length === 0) {
            throw new Error("Series data not found in response");
        }

        const doc = json.series.docs[0];
        
        if (!doc.period || !doc.value) {
            throw new Error("Series contains no observation data");
        }

        // Zip period and value arrays
        // DBnomics returns aligned arrays: period=['2020','2021'] value=[100, 102]
        const result = doc.period.map((date: string, index: number) => ({
            date: date.toString(),
            value: doc.value[index]
        })).filter((item: any) => item.value !== null && item.value !== undefined);

        return result;
    } catch (error: any) {
        console.error("DBnomics data fetch failed:", error);
        throw new Error(error.message || "Failed to download series data");
    }
};
