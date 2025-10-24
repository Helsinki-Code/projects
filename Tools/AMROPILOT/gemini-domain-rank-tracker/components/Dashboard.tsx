import React from 'react';
import type { MonitoringInstance } from '../types';
import { MonitoringCard } from './MonitoringCard';

interface DashboardProps {
    instances: MonitoringInstance[];
    onAddNew: () => void;
    onViewDetails: (id: string) => void;
    onToggleActive: (id: string) => void;
    onDelete: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ instances, onAddNew, onViewDetails, onToggleActive, onDelete }) => {
    return (
        <div className="animate-fade-in">
            <div className="flex justify-end mb-6">
                <button 
                    onClick={onAddNew}
                    className="bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 px-5 rounded-lg transition-colors flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    Add New Project
                </button>
            </div>
            {instances.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {instances.map(instance => (
                        <MonitoringCard 
                            key={instance.id}
                            instance={instance}
                            onViewDetails={onViewDetails}
                            onToggleActive={onToggleActive}
                            onDelete={onDelete}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 px-6 bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-300">No Projects Yet</h3>
                    <p className="text-slate-500 dark:text-slate-400 mt-2 mb-6">Click "Add New Project" to start tracking your first domain.</p>
                    <button 
                        onClick={onAddNew}
                        className="bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 px-5 rounded-lg transition-colors"
                    >
                        Get Started
                    </button>
                </div>
            )}
        </div>
    );
};