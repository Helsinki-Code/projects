import React from 'react';

export const InitialCheckLoader: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center space-y-3 text-center w-full">
            <div className="relative w-16 h-16 flex items-center justify-center">
                <div className="absolute w-full h-full rounded-full border-2 border-sky-500/30"></div>
                <div 
                    className="absolute w-full h-full rounded-full border-t-2 border-sky-500 animate-spin"
                    style={{ animationDuration: '1s' }}
                ></div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-sky-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                First-time analysis...
            </p>
        </div>
    );
};