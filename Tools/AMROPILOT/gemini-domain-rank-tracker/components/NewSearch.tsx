import React, { useState } from 'react';
import type { ScheduleInterval, SearchHistoryItem } from '../types';

interface NewSearchProps {
    onAdd: (domain: string, keyword: string, location: string, interval: ScheduleInterval) => void;
    onCancel: () => void;
    searchHistory: SearchHistoryItem[];
}

const scheduleOptions: { value: ScheduleInterval; label: string }[] = [
    { value: 'none', label: 'One-Time Check' },
    { value: '5m', label: 'Every 5 Minutes' },
    { value: '30m', label: 'Every 30 Minutes' },
    { value: '1h', label: 'Every Hour' },
    { value: '24h', label: 'Every 24 Hours' },
    { value: '7d', label: 'Every Week' },
];

export const NewSearch: React.FC<NewSearchProps> = ({ onAdd, onCancel, searchHistory }) => {
    const [domain, setDomain] = useState<string>('');
    const [keyword, setKeyword] = useState<string>('');
    const [location, setLocation] = useState<string>('');
    const [interval, setInterval] = useState<ScheduleInterval>('none');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (domain.trim() && keyword.trim()) {
            setIsSubmitting(true);
            onAdd(domain.trim(), keyword.trim(), location.trim(), interval);
        }
    };

    const handleHistoryClick = (item: SearchHistoryItem) => {
        setDomain(item.domain);
        setKeyword(item.keyword);
        setLocation(item.location);
    };

    return (
        <div className="bg-white dark:bg-slate-800/50 dark:backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-700 animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">Add New Project</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="domain" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                            Domain
                        </label>
                        <input
                            type="text"
                            id="domain"
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            placeholder="e.g., wikipedia.org"
                            className="w-full bg-slate-100 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-shadow"
                            required
                            disabled={isSubmitting}
                        />
                    </div>
                    <div>
                        <label htmlFor="keyword" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                            Keyword
                        </label>
                        <input
                            type="text"
                            id="keyword"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="e.g., what is a supernova"
                           className="w-full bg-slate-100 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-shadow"
                            required
                            disabled={isSubmitting}
                        />
                    </div>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="location" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                            Location (Optional)
                        </label>
                        <input
                            type="text"
                            id="location"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="e.g., San Francisco, CA"
                            className="w-full bg-slate-100 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-shadow"
                            disabled={isSubmitting}
                        />
                    </div>
                     <div>
                        <label htmlFor="interval" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                            Check Interval
                        </label>
                        <select
                            id="interval"
                            value={interval}
                            onChange={(e) => setInterval(e.target.value as ScheduleInterval)}
                            disabled={isSubmitting}
                             className="w-full bg-slate-100 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-shadow appearance-none"
                             style={{
                                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                                backgroundPosition: 'right 0.5rem center',
                                backgroundRepeat: 'no-repeat',
                                backgroundSize: '1.5em 1.5em',
                                paddingRight: '2.5rem',
                              }}
                        >
                            {scheduleOptions.map(opt => (
                                <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-800">{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="flex justify-end gap-4 pt-4">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-slate-800 dark:text-white font-bold py-2 px-4 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting || !domain.trim() || !keyword.trim()}
                        className="min-w-[150px] flex justify-center items-center bg-sky-600 hover:bg-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-slate-800 focus:ring-sky-500"
                    >
                        {isSubmitting ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Adding...
                            </>
                        ) : 'Add & Start Tracking'}
                    </button>
                </div>
            </form>

            {searchHistory.length > 0 && (
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 mb-3">Recent Searches</h3>
                    <div className="flex flex-wrap gap-2">
                        {searchHistory.map((item, index) => (
                            <button 
                                key={index}
                                onClick={() => handleHistoryClick(item)}
                                className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-xs rounded-full py-1.5 px-3 transition-colors"
                            >
                                {item.domain} / "{item.keyword}" {item.location && `(${item.location})`}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};