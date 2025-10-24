import React, { useMemo } from 'react';
import type { RankHistory } from '../types';

interface SparklineProps {
    history: RankHistory[];
}

export const Sparkline: React.FC<SparklineProps> = ({ history }) => {
    const points = useMemo(() => {
        if (history.length < 2) return '';
        
        const numericHistory = history
            .map(h => ({ ...h, pos: h.position === 'Not Found' ? null : parseInt(h.position, 10) }))
            .slice(-30); // Use last 30 entries for sparkline

        const rankedPositions = numericHistory.filter(h => h.pos !== null).map(h => h.pos as number);
        if (rankedPositions.length < 2) return '';

        const maxRank = Math.max(...rankedPositions);
        const minRank = Math.min(...rankedPositions);
        const yRange = (maxRank - minRank) > 0 ? (maxRank - minRank) : 1;

        const notFoundY = maxRank + yRange * 0.1;

        return numericHistory.map((h, i) => {
            const x = (i / (numericHistory.length - 1)) * 100;
            const yValue = h.pos ?? notFoundY;
            const y = 100 - ((yValue - minRank) / yRange) * 100;
            return `${x},${y}`;
        }).join(' ');

    }, [history]);
    
    if (!points) return <div className="w-full h-full flex items-center justify-center text-xs text-slate-600">No trend data</div>;

    return (
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
             <defs>
                <linearGradient id="spark-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
            </defs>
            <polyline
                fill="none"
                stroke="url(#spark-gradient)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
            />
        </svg>
    );
};
