import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';

const PRESET_DURATIONS = [
  { label: '5 min (Iniciante/Azul)', seconds: 300 },
  { label: '6 min (Roxa/Específico)', seconds: 360 },
  { label: '8 min (Marrom)', seconds: 480 },
  { label: '10 min (Preta IBJJF)', seconds: 600 },
];

export const BjjRoundTimer: React.FC = () => {
  const [selectedDuration, setSelectedDuration] = useState(360);
  const [secondsLeft, setSecondsLeft] = useState(360);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const progressPercent = Math.round(
    ((selectedDuration - secondsLeft) / selectedDuration) * 100
  );

  return (
    <div className="rounded-lg bg-[#141414] border border-white/20 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[#238852]" />
            <p className="text-xs font-robur-display font-bold uppercase tracking-[0.25em] text-[#238852]">
              Cronómetro Oficial de Rola · IBJJF
            </p>
          </div>
          <h2 className="text-base font-bold text-white mt-0.5">
            Temporizador de Tatame — Glória e Brio
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_DURATIONS.map((preset) => (
            <button
              key={preset.seconds}
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSelectedDuration(preset.seconds);
                setSecondsLeft(preset.seconds);
              }}
              className={`px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedDuration === preset.seconds
                  ? 'bg-[#238852] text-white'
                  : 'bg-[#0B0B0B] text-neutral-300 hover:text-white border border-white/15'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-md bg-[#0B0B0B] border border-white/15 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-3xl sm:text-4xl font-bold text-white tabular-nums tracking-tight">
            {minutes}:{seconds}
          </span>
          <span className="text-xs font-semibold text-[#238852]">
            {isRunning
              ? 'Combate em andamento!'
              : secondsLeft === 0
              ? 'Fim do Rola · Oss!'
              : 'Pronto para iniciar'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className="robur-btn-glow min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            {isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pausar Rola</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Iniciar Combate</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setSecondsLeft(selectedDuration);
            }}
            aria-label="Reiniciar cronómetro de rola"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-white/15 bg-[#141414] hover:border-white/30 text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-[#238852] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};
