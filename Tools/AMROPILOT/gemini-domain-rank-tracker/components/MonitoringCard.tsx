import React from 'react';
import type { MonitoringInstance } from '../types';
import { Sparkline } from './Sparkline';
import { InitialCheckLoader } from './InitialCheckLoader';

interface MonitoringCardProps {
    instance: MonitoringInstance;
    onViewDetails: (id: string) => void;
    onToggleActive: (id: string) => void;
    onDelete: (id: string) => void;
}

export const MonitoringCard: React.FC<MonitoringCardProps> = ({ instance, onViewDetails, onToggleActive, onDelete }) => {
    const latestHistory = instance.history[instance.history.length - 1];

    const getRankDisplay = () => {
        if (!latestHistory) {
            return { text: 'Pending...', color: 'text-slate-500 dark:text-slate-400' };
        }
        const isRanked = /^\d+$/.test(latestHistory.position);
        if (isRanked) {
            return { text: `#${latestHistory.position}`, color: 'text-green-600 dark:text-green-400' };
        }
        return { text: latestHistory.position, color: 'text-yellow-500' };
    };
    
    const rankDisplay = getRankDisplay();

    return (
        <div className="bg-white dark:bg-slate-800/70 dark:backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-5 flex flex-col justify-between transition-all hover:border-sky-500/50 hover:shadow-sky-900/20">
            <div>
                <div className="flex justify-between items-start">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${instance.isActive ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-400'}`}>
                        {instance.isActive ? 'Active' : 'Paused'}
                    </span>
                    <div className="text-slate-500 dark:text-slate-500 text-xs">
                        {instance.lastChecked ? `Last check: ${new Date(instance.lastChecked).toLocaleTimeString()}` : 'Pending...'}
                    </div>
                </div>
                <div className="mt-3">
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white truncate" title={instance.domain}>{instance.domain}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate" title={instance.keyword}>"{instance.keyword}"</p>
                </div>

                <div className="my-4 flex justify-between items-end gap-4 min-h-[76px]">
                    {instance.isChecking ? (
                        <div className="w-full flex items-center justify-center">
                           <InitialCheckLoader />
                        </div>
                    ) : (
                        <>
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">Current Rank</div>
                                <div className={`text-4xl font-bold ${rankDisplay.color}`}>
                                    {rankDisplay.text}
                                </div>
                            </div>
                            <div className="w-24 h-12">
                               <Sparkline history={instance.history} />
                            </div>
                        </>
                    )}
                </div>

                {latestHistory?.aiInsight && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-4 truncate italic border-l-2 border-sky-300 dark:border-sky-700 pl-2" title={latestHistory.aiInsight}>
                        {latestHistory.aiInsight}
                    </p>
                )}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-4 flex justify-between items-center gap-2">
                 <button onClick={() => onViewDetails(instance.id)} className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
                    View Details
                </button>
                 <div className="flex">
                    {instance.interval !== 'none' && (
                         <button onClick={() => onToggleActive(instance.id)} title={instance.isActive ? 'Pause' : 'Resume'} className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                            {instance.isActive ? 
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg> :
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                            }
                         </button>
                     )}
                     <button onClick={() => { if(confirm('Are you sure you want to delete this project?')) onDelete(instance.id) }} title="Delete" className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-500 transition-colors">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                     </button>
                 </div>
            </div>
        </div>
    );
}