import React from 'react';
import { TooltipProps } from 'recharts';
import { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';

export const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#09090b]/70 backdrop-blur-xl border border-white/10 p-3.5 rounded-lg shadow-2xl min-w-[160px] transition-all duration-200 ease-out">
        {label && <p className="text-quantum-subtext text-[10px] font-medium tracking-widest uppercase mb-2.5 border-b border-white/10 pb-2">{label}</p>}
        <div className="flex flex-col gap-2">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-2.5">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: entry.color, boxShadow: `0 0 10px ${entry.color}` }}
                />
                <span className="text-zinc-300 font-light text-[13px] capitalize">{entry.name}</span>
              </div>
              <span className="text-white font-medium text-[13px]">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};
