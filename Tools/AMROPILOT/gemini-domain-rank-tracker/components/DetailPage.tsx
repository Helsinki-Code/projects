import React from 'react';
import type { MonitoringInstance } from '../types';
import { RankHistoryDisplay } from './RankHistoryDisplay';
import { HistoryTimeline } from './HistoryTimeline';

interface DetailPageProps {
    instance: MonitoringInstance;
    onBack: () => void;
    onToggleActive: (id: string) => void;
    onDelete: (id: string) => void;
}

const intervalLabels: { [key: string]: string } = {
    'none': 'One-Time',
    '5m': '5 Minutes',
    '30m': '30 Minutes',
    '1h': '1 Hour',
    '24h': '24 Hours',
    '7d': 'Weekly',
}

export const DetailPage: React.FC<DetailPageProps> = ({ instance, onBack, onToggleActive, onDelete }) => {
    const latestHistory = instance.history[instance.history.length - 1];
    const isRanked = latestHistory && /^\d+$/.test(latestHistory.position);

    const handleExportCsv = () => {
        if (instance.history.length === 0) {
            alert("No history available to export.");
            return;
        }

        const headers = ['timestamp', 'date_time', 'position', 'ai_insight'];
        const csvRows = [headers.join(',')];

        instance.history.forEach(entry => {
            const timestamp = entry.timestamp;
            const dateTime = new Date(timestamp).toLocaleString();
            const position = entry.position;
            const insight = `"${entry.aiInsight?.replace(/"/g, '""') || ''}"`; // Escape quotes
            csvRows.push([timestamp, dateTime, position, insight].join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.setAttribute('href', url);
        const filename = `${instance.domain}_${instance.keyword}_rank_history.csv`.replace(/\s+/g, '_');
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-8 animate-fade-in">
             <div className="flex justify-between items-center flex-wrap gap-4">
                <button onClick={onBack} className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Back to Dashboard
                </button>
                 <div className="flex items-center gap-2">
                    <button
                        onClick={handleExportCsv}
                        className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm flex items-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        Export CSV
                    </button>
                 </div>
             </div>

            <div className="p-6 bg-white dark:bg-slate-800/50 dark:backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white break-all">{instance.domain}</h2>
                        <p className="text-slate-500 dark:text-slate-400">Keyword: <span className="font-semibold text-slate-600 dark:text-slate-300">"{instance.keyword}"</span></p>
                        {instance.location && <p className="text-slate-500 dark:text-slate-400">Location: <span className="font-semibold text-slate-600 dark:text-slate-300">{instance.location}</span></p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                         {instance.interval !== 'none' && (
                            <button
                                onClick={() => onToggleActive(instance.id)}
                                className={`font-bold py-2 px-4 rounded-lg transition-colors text-sm text-white ${
                                    instance.isActive
                                        ? 'bg-yellow-500 hover:bg-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-500'
                                        : 'bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-500'
                                }`}
                            >
                                {instance.isActive ? 'Pause' : 'Resume'}
                            </button>
                        )}
                        <button
                            onClick={() => { if(confirm('Are you sure you want to delete this project?')) onDelete(instance.id) }}
                            className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                        >
                            Delete
                        </button>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center border-t border-slate-200 dark:border-slate-700 pt-6">
                    <div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">Current Rank</div>
                        <div className={`text-3xl font-bold mt-1 ${isRanked ? 'text-green-500 dark:text-green-400' : 'text-yellow-500'}`}>
                           {latestHistory ? (isRanked ? `#${latestHistory.position}` : latestHistory.position) : 'N/A'}
                        </div>
                    </div>
                     <div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">Last Checked</div>
                        <div className="text-lg font-medium text-slate-700 dark:text-slate-200 mt-2">
                            {instance.lastChecked ? new Date(instance.lastChecked).toLocaleString() : 'Never'}
                        </div>
                    </div>
                    <div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">Status</div>
                        <div className={`text-lg font-medium mt-2 flex items-center justify-center gap-2 ${instance.isActive ? 'text-green-500 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                           <span className={`h-2 w-2 rounded-full ${instance.isActive ? 'bg-green-500 dark:bg-green-400' : 'bg-slate-400'}`}></span>
                           {instance.isActive ? 'Active' : 'Paused'}
                        </div>
                    </div>
                    <div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">Interval</div>
                        <div className="text-lg font-medium text-slate-700 dark:text-slate-200 mt-2">
                            {intervalLabels[instance.interval]}
                        </div>
                    </div>
                </div>
            </div>

            <RankHistoryDisplay history={instance.history} />
            <HistoryTimeline history={instance.history} />
        </div>
    );
};