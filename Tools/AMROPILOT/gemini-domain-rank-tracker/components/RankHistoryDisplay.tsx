import React, { useState, useRef, useMemo } from 'react';
import type { RankHistory } from '../types';

interface RankHistoryDisplayProps {
    history: RankHistory[];
}

// Function to create a smooth path for the line chart
const createSvgPath = (points: { x: number; y: number }[]): string => {
    if (points.length < 2) return '';
    
    let path = `M ${points[0].x},${points[0].y}`;
    
    for (let i = 0; i < points.length - 1; i++) {
        const x1 = points[i].x;
        const y1 = points[i].y;
        const x2 = points[i + 1].x;
        const y2 = points[i + 1].y;
        
        const controlPointX1 = x1 + (x2 - x1) * 0.3;
        const controlPointY1 = y1;
        const controlPointX2 = x2 - (x2 - x1) * 0.3;
        const controlPointY2 = y2;
        
        path += ` C ${controlPointX1},${controlPointY1} ${controlPointX2},${controlPointY2} ${x2},${y2}`;
    }
    
    return path;
};

export const RankHistoryDisplay: React.FC<RankHistoryDisplayProps> = ({ history }) => {
    const [tooltip, setTooltip] = useState<{ x: number; y: number; rank: string; time: string } | null>(null);
    const svgRef = useRef<SVGSVGElement>(null);

    const { points, yAxisUpperBound, hasData } = useMemo(() => {
        const numericHistory = history
            .map(h => ({ ...h, pos: h.position === 'Not Found' ? null : parseInt(h.position, 10) }))
            .filter(h => h.timestamp);

        if (numericHistory.length === 0) return { points: [], yAxisUpperBound: 50, hasData: false };

        const rankedPositions = numericHistory.filter(h => h.pos !== null).map(h => h.pos as number);
        const maxRank = rankedPositions.length > 0 ? Math.max(...rankedPositions) : 50;
        const yAxisUpperBound = Math.ceil((maxRank > 10 ? maxRank : 10) / 10) * 10 + 10;
        
        const notFoundY = yAxisUpperBound; // "Not Found" items will be at the bottom

        const points = numericHistory.map((h, i) => {
            const x = (i / (numericHistory.length - 1 || 1)) * 100;
            const yValue = h.pos ?? notFoundY;
            const y = 100 - ((yValue / yAxisUpperBound) * 100);
            return { x, y, rank: h.position, timestamp: h.timestamp };
        });

        return { points, yAxisUpperBound, hasData: true };
    }, [history]);
    
    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!svgRef.current || points.length === 0) return;
        const svgRect = svgRef.current.getBoundingClientRect();
        const svgX = e.clientX - svgRect.left;
        const svgWidth = svgRect.width;
        
        const percentX = (svgX / svgWidth) * 100;
        
        const closestPoint = points.reduce((prev, curr) => 
            Math.abs(curr.x - percentX) < Math.abs(prev.x - percentX) ? curr : prev
        );

        const tooltipX = (closestPoint.x / 100) * svgWidth;
        const tooltipY = (closestPoint.y / 100) * svgRect.height;
        
        setTooltip({
            x: tooltipX,
            y: tooltipY,
            rank: closestPoint.rank,
            time: new Date(closestPoint.timestamp).toLocaleString()
        });
    };

    const handleMouseLeave = () => {
        setTooltip(null);
    };

    const linePath = createSvgPath(points.map(p => ({x: p.x, y: p.y})));
    const areaPath = `${linePath} V 100 H ${points[0]?.x || 0} Z`;

    return (
        <div className="w-full p-4 md:p-6 bg-white dark:bg-slate-800/50 dark:backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-6">Rank Performance</h2>
            {!hasData ? (
                 <div className="h-80 flex items-center justify-center text-slate-500 dark:text-slate-500">
                    <p>Not enough data to display chart. Check back after the next run.</p>
                </div>
            ) : (
                <div className="relative h-80">
                     {/* Y-Axis Labels */}
                    <div className="absolute left-0 -translate-x-full pr-4 top-0 bottom-0 flex flex-col justify-between text-xs text-slate-500 dark:text-slate-500 text-right">
                        <span>1</span>
                        <span>{Math.round(yAxisUpperBound / 2)}</span>
                        <span>{yAxisUpperBound - 10}</span>
                    </div>

                    <div className="h-full w-full relative">
                        {/* Grid Lines */}
                        <div className="absolute inset-0 grid grid-rows-3">
                            <div className="border-b border-slate-200 dark:border-slate-700/50"></div>
                            <div className="border-b border-slate-200 dark:border-slate-700/50"></div>
                            <div></div>
                        </div>

                        <svg
                            ref={svgRef}
                            className="w-full h-full overflow-visible"
                            onMouseMove={handleMouseMove}
                            onMouseLeave={handleMouseLeave}
                            preserveAspectRatio="none"
                            viewBox="0 0 100 100"
                        >
                            <defs>
                                <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#38bdf8" />
                                    <stop offset="100%" stopColor="#818cf8" />
                                </linearGradient>
                                <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
                                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            
                            {points.length > 1 && (
                                <>
                                    <path d={linePath} fill="none" stroke="url(#line-gradient)" strokeWidth="0.8" />
                                    <path d={areaPath} fill="url(#area-gradient)" stroke="none" />
                                </>
                            )}
                            
                             {/* Data Points */}
                            {points.map((p, i) => {
                                const isRanked = p.rank !== 'Not Found';
                                return (
                                    <circle key={i} cx={`${p.x}%`} cy={`${p.y}%`} r="1.2"
                                        className={isRanked ? 'fill-sky-400' : 'fill-yellow-500'}
                                        strokeWidth="0.5"
                                        stroke="rgba(255,255,255,0.8)"
                                        className-dark="stroke-rgba(14, 16, 21, 0.8)"
                                    />
                                );
                            })}
                        </svg>

                        {/* Interactive Tooltip */}
                        {tooltip && (
                            <>
                                <div className="absolute top-0 bottom-0 bg-slate-400/50 dark:bg-slate-500/50 w-px pointer-events-none" style={{ left: `${tooltip.x}px` }}></div>
                                <div className="absolute bg-slate-800 text-white dark:bg-slate-900 text-xs rounded py-1 px-3 pointer-events-none ring-1 ring-slate-700 shadow-xl"
                                     style={{ 
                                        left: `${tooltip.x}px`, 
                                        top: `${tooltip.y}px`, 
                                        transform: `translate(-50%, -120%)`
                                    }}
                                >
                                    <div className="font-bold text-base">{tooltip.rank === 'Not Found' ? 'Not Found' : `#${tooltip.rank}`}</div>
                                    <div className="text-slate-300 dark:text-slate-400 text-[10px] whitespace-nowrap">{tooltip.time}</div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};