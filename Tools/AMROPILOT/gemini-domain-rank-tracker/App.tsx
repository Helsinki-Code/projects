import React, { useState, useCallback, useRef, useEffect } from 'react';
import { fetchDomainRank, fetchRankInsight } from './services/geminiService';
import type { ScheduleInterval, MonitoringInstance, RankHistory, SearchHistoryItem } from './types';
import { Dashboard } from './components/Dashboard';
import { DetailPage } from './components/DetailPage';
import { NewSearch } from './components/NewSearch';
import { ErrorAlert } from './components/ErrorAlert';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTheme } from './hooks/useTheme';
import { ThemeSwitcher } from './components/ThemeSwitcher';

const intervalDurations: { [key in ScheduleInterval]: number } = {
    'none': 0,
    '5m': 5 * 60 * 1000,
    '30m': 30 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
};

const App: React.FC = () => {
    const [instances, setInstances] = useLocalStorage<MonitoringInstance[]>('monitoringInstances', []);
    const [searchHistory, setSearchHistory] = useLocalStorage<SearchHistoryItem[]>('searchHistory', []);
    const [view, setView] = useState<'dashboard' | 'new' | 'details'>('dashboard');
    const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [needsInitialCheck, setNeedsInitialCheck] = useState<string | null>(null);
    const { theme, toggleTheme } = useTheme();

    const intervalRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());
    const instancesRef = useRef(instances);
    
    useEffect(() => {
        instancesRef.current = instances;
    }, [instances]);

    const performRankCheck = useCallback(async (instanceId: string) => {
        // Use a function to get the latest state, preventing stale closures
        const getInstance = () => instancesRef.current.find(inst => inst.id === instanceId);
        let instance = getInstance();
        if (!instance) return;

        setInstances(prev => prev.map(inst => 
            inst.id === instanceId ? { ...inst, isChecking: true } : inst
        ));
        setError(null);

        try {
            const result = await fetchDomainRank(instance.domain, instance.keyword, instance.location);
            
            // Re-fetch instance state before updating to get the most recent history
            instance = getInstance();
            if(!instance) return;

            const previousHistory = instance.history[instance.history.length - 1];
            const previousPosition = previousHistory ? previousHistory.position : null;

            const insight = await fetchRankInsight(
                instance.domain,
                instance.keyword,
                result.position,
                previousPosition,
                result.sources
            );
            
            const newHistoryEntry: RankHistory = { 
                position: result.position, 
                timestamp: Date.now(),
                aiInsight: insight,
            };
            
            setInstances(prev => prev.map(inst => 
                inst.id === instanceId 
                    ? { ...inst, history: [...inst.history, newHistoryEntry], lastChecked: Date.now() } 
                    : inst
            ));

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setInstances(prev => prev.map(inst => 
                inst.id === instanceId ? { ...inst, isActive: false } : inst
            ));
        } finally {
             setInstances(prev => prev.map(inst => 
                inst.id === instanceId ? { ...inst, isChecking: false } : inst
            ));
        }
    }, [setInstances]);

    useEffect(() => {
        if (needsInitialCheck) {
            performRankCheck(needsInitialCheck);
            setNeedsInitialCheck(null);
        }
    }, [needsInitialCheck, performRankCheck]);

     const stopMonitoring = useCallback((instanceId: string) => {
        if (intervalRefs.current.has(instanceId)) {
            clearInterval(intervalRefs.current.get(instanceId));
            intervalRefs.current.delete(instanceId);
        }
    }, []);

    const startMonitoring = useCallback((instance: MonitoringInstance) => {
        if (instance.interval === 'none' || !instance.isActive) return;

        stopMonitoring(instance.id);

        const duration = intervalDurations[instance.interval];
        if (duration > 0) {
            const timer = setInterval(() => {
                performRankCheck(instance.id);
            }, duration);
            intervalRefs.current.set(instance.id, timer);
        }
    }, [performRankCheck, stopMonitoring]);

    useEffect(() => {
        instances.forEach(instance => {
            if (instance.isActive && instance.interval !== 'none') {
                startMonitoring(instance);
            } else {
                stopMonitoring(instance.id);
            }
        });

        return () => {
            intervalRefs.current.forEach(timer => clearInterval(timer));
        };
    }, [instances, startMonitoring, stopMonitoring]);


    const handleAddInstance = (domain: string, keyword: string, location: string, interval: ScheduleInterval) => {
        const newInstance: MonitoringInstance = {
            id: crypto.randomUUID(),
            domain,
            keyword,
            location,
            interval,
            history: [],
            isActive: interval !== 'none',
            lastChecked: null,
            isChecking: false,
        };
        
        // Add to search history
        setSearchHistory(prev => {
            const newSearch: SearchHistoryItem = { domain, keyword, location };
            const isDuplicate = prev.some(
                item => item.domain === domain && item.keyword === keyword && item.location === location
            );
            if (isDuplicate) return prev;
            return [newSearch, ...prev].slice(0, 10); // Keep last 10
        });

        setInstances(prev => [...prev, newInstance]);
        setNeedsInitialCheck(newInstance.id);
        setView('dashboard');
    };

    const handleToggleActive = (instanceId: string) => {
        setInstances(prev => prev.map(inst => 
            inst.id === instanceId ? { ...inst, isActive: !inst.isActive } : inst
        ));
    };

    const handleDeleteInstance = (instanceId: string) => {
        stopMonitoring(instanceId);
        setInstances(prev => prev.filter(inst => inst.id !== instanceId));
        if (selectedInstanceId === instanceId) {
            setView('dashboard');
            setSelectedInstanceId(null);
        }
    };

    const handleViewDetails = (instanceId: string) => {
        setSelectedInstanceId(instanceId);
        setView('details');
    };

    const renderContent = () => {
        const selectedInstance = instances.find(inst => inst.id === selectedInstanceId);

        if (view === 'new') {
            return <NewSearch onAdd={handleAddInstance} onCancel={() => setView('dashboard')} searchHistory={searchHistory} />;
        }
        if (view === 'details' && selectedInstance) {
            return <DetailPage instance={selectedInstance} onBack={() => setView('dashboard')} onToggleActive={handleToggleActive} onDelete={handleDeleteInstance} />;
        }
        return <Dashboard instances={instances} onAddNew={() => setView('new')} onViewDetails={handleViewDetails} onToggleActive={handleToggleActive} onDelete={handleDeleteInstance}/>;
    };
    
    return (
        <div className="min-h-screen bg-slate-100 dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-700 text-slate-800 dark:text-white font-sans flex flex-col items-center p-4 md:p-8 transition-colors duration-300">
            <div className="w-full max-w-5xl mx-auto">
                 <header className="relative text-center mb-10">
                    <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-sky-500 to-blue-600 dark:from-sky-400 dark:to-blue-500">
                        Rank Dashboard
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-lg">
                        Multi-Project SERP Monitoring Powered by Gemini
                    </p>
                    <div className="absolute top-0 right-0">
                       <ThemeSwitcher theme={theme} toggleTheme={toggleTheme} />
                    </div>
                </header>

                <main>
                    {error && <div className="mb-4"><ErrorAlert message={error} /></div>}
                    {renderContent()}
                </main>

                <footer className="text-center mt-12 text-slate-500 dark:text-slate-500 text-sm">
                    <p>&copy; {new Date().getFullYear()} Gemini Domain Rank Tracker. All data is fetched in real-time.</p>
                </footer>
            </div>
        </div>
    );
};

export default App;