import React from 'react';
import { SolarSparkLogo } from './SolarSparkLogo';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Initializing Sun Charge Digital Twin & Engineering Engine...',
}) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1120] text-[#F8FAFC]">
      <div className="flex flex-col items-center gap-5 animate-pulse">
        <SolarSparkLogo variant="icon" className="h-20 w-20" />
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            SUN <span className="text-[#FACC15]">CHARGE</span>
          </h1>
          <p className="mt-1 text-xs tracking-widest text-[#10B981] uppercase">
            Powering Sustainable Mobility
          </p>
        </div>
      </div>
      <div className="mt-8 w-64 overflow-hidden rounded-full bg-[#1E293B] h-1.5">
        <div className="h-full w-1/2 animate-[pulse_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#FACC15] via-[#10B981] to-[#38BDF8]" />
      </div>
      <p className="mt-4 text-xs text-[#94A3B8]">{message}</p>
      <p className="mt-12 text-[11px] text-[#94A3B8]/60">Developed by Team SparkGenX</p>
    </div>
  );
};
