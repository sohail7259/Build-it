import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ComponentId, ModelMode, StationState } from '@shared/types/station';
import { api } from '../services/api';
import type { CameraPreset, DashboardPageId } from '../types/ui';

interface StationContextValue {
  state: StationState | null;
  connected: boolean;
  error: string | null;
  activePage: DashboardPageId;
  setActivePage: (page: DashboardPageId) => void;
  selectedComponentId: ComponentId | null;
  setSelectedComponentId: (id: ComponentId | null) => void;
  cameraPreset: CameraPreset;
  setCameraPreset: (preset: CameraPreset) => void;
  modelMode: ModelMode;
  setModelMode: (mode: ModelMode) => void;
  graphicsQuality: 'low' | 'medium' | 'high';
  setGraphicsQuality: (q: 'low' | 'medium' | 'high') => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  presentationOpen: boolean;
  setPresentationOpen: (v: boolean) => void;
}

const StationContext = createContext<StationContextValue | null>(null);

export const StationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StationState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<DashboardPageId>('overview');
  const [selectedComponentId, setSelectedComponentId] = useState<ComponentId | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [modelMode, setModelMode] = useState<ModelMode>('procedural');
  const [graphicsQuality, setGraphicsQuality] = useState<'low' | 'medium' | 'high'>('medium');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getState()
      .then((initial) => {
        if (active) setState(initial);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      });

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        if (active) {
          setConnected(true);
          setError(null);
        }
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as { type: string; state: StationState };
          if (msg.type === 'STATE_UPDATE' && active) {
            setState(msg.state);
          }
        } catch {
          // ignore malformed messages
        }
      };
      ws.onclose = () => {
        if (active) {
          setConnected(false);
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, []);

  return (
    <StationContext.Provider
      value={{
        state,
        connected,
        error,
        activePage,
        setActivePage,
        selectedComponentId,
        setSelectedComponentId,
        cameraPreset,
        setCameraPreset,
        modelMode,
        setModelMode,
        graphicsQuality,
        setGraphicsQuality,
        reducedMotion,
        setReducedMotion,
        presentationOpen,
        setPresentationOpen,
      }}
    >
      {children}
    </StationContext.Provider>
  );
};

export function useStation(): StationContextValue {
  const ctx = useContext(StationContext);
  if (!ctx) throw new Error('useStation must be used inside StationProvider');
  return ctx;
}
