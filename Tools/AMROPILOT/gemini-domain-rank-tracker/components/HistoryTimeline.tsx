import React from 'react';
import type { RankHistory } from '../types';

interface HistoryTimelineProps {
    history: RankHistory[];
}

const HistoryItem: React.FC<{ item: RankHistory; isLast: boolean }> = ({ item, isLast }) => {
    const isRanked = /^\d+$/.test(item.position);
    
    return (
        <div className="relative pl-8 animate-fade-in">
            {/* Timeline line */}
            {!isLast && <div className="absolute left-[10px] top-5 -bottom-4 w-0.5 bg-slate-200 dark:bg-slate-700"></div>}
            
            {/* Timeline dot */}
            <div className={`absolute left-0 top-3 h-5 w-5 rounded-full border-4 border-white dark:border-slate-800 flex items-center justify-center ${isRanked ? 'bg-sky-500' : 'bg-yellow-500'}`}></div>

            <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div className="flex items-baseline gap-3">
                    <p className={`text-2xl font-bold ${isRanked ? 'text-slate-900 dark:text-white' : 'text-yellow-500 dark:text-yellow-400'}`}>
                        {isRanked ? `#${item.position}` : item.position}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-500">
                        {new Date(item.timestamp).toLocaleString()}
                    </p>
                </div>
            </div>
            {item.aiInsight && (
                <div className="mt-2 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50 text-sm">
                    <p><span className="font-bold text-sky-600 dark:text-sky-400">AI Insight:</span> {item.aiInsight}</p>
                </div>
            )}
        </div>
    )
};

export const HistoryTimeline: React.FC<HistoryTimelineProps> = ({ history }) => {
    const reversedHistory = [...history].reverse();

    if (history.length === 0) {
        return (
            <div className="w-full p-6 bg-white dark:bg-slate-800/50 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 text-center text-slate-500">
                <p>No crawl history yet. The first check is in progress or scheduled.</p>
            </div>
        );
    }

    return (
        <div className="w-full p-4 md:p-6 bg-white dark:bg-slate-800/50 dark:backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
             <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-6">Crawl History & Insights</h2>
             <div className="space-y-8">
                {reversedHistory.map((item, index) => (
                    <HistoryItem key={item.timestamp} item={item} isLast={index === reversedHistory.length - 1} />
                ))}
             </div>
        </div>
    );
};