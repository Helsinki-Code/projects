export interface GroundingSource {
    uri: string;
    title: string;
}

export interface RankResult {
    position: string;
    domain: string;
    keyword: string;
    sources: GroundingSource[];
    searchedDepth: number;
    location?: string;
}

export type ScheduleInterval = 'none' | '5m' | '30m' | '1h' | '24h' | '7d';

export interface RankHistory {
    position: string;
    timestamp: number;
    aiInsight?: string;
}

export interface MonitoringInstance {
    id: string;
    domain: string;
    keyword: string;
    location: string;
    interval: ScheduleInterval;
    history: RankHistory[];
    isActive: boolean;
    lastChecked: number | null;
    isChecking?: boolean;
}

export interface SearchHistoryItem {
    domain: string;
    keyword: string;
    location: string;
}