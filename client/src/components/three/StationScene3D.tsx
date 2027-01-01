import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { ComponentId, ModelMode, StationState, VehicleSession } from '@shared/types/station';
import type { CameraPreset } from '../../types/ui';
import { StationFallback2D } from './StationFallback2D';

interface StationScene3DProps {
  state: StationState;
  selectedId: ComponentId | null;
  onSelect: (id: ComponentId) => void;
  cameraPreset: CameraPreset;
  modelMode: ModelMode;
  quality: 'low' | 'medium' | 'high';
  reducedMotion: boolean;
}

const BAY_POSITIONS: Record<string, [number, number, number]> = {
  PARKING_BAY_01: [-7.5, 0, 2],
  PARKING_BAY_02: [-2.5, 0, 2],
  PARKING_BAY_03: [2.5, 0, 2],
  PARKING_BAY_04: [7.5, 0, 2],
};

const WAITING_POSITIONS: Array<[number, number, number]> = [
  [-7.5, 0, 10.5],
  [-2.5, 0, 10.5],
  [2.5, 0, 10.5],
  [7.5, 0, 10.5],
];

const COMPONENT_FOCUS: Record<string, [number, number, number]> = {
  SOLAR_ARRAY_01: [0, 4.5, 0],
  SOLAR_CANOPY_01: [0, 3, 0],
  BATTERY_BESS_01: [-14, 1.5, -5],
  INVERTER_01: [-14, 1.2, 0.5],
  GRID_TRANSFORMER_01: [-14, 1.2, 5.5],
  CHARGER_DC_01: [-7.5, 1.2, -1.5],
  CHARGER_DC_02: [-2.5, 1.2, -1.5],
  CHARGER_AC_01: [2.5, 1.2, -1.5],
  CHARGER_AC_02: [7.5, 1.2, -1.5],
  CONTROL_ROOM: [14, 2, -4],
  WAITING_AREA: [14, 1.5, 3],
  SUN_CHARGE_SIGN: [14, 2.5, 9],
};

const CameraRig: React.FC<{ preset: CameraPreset; selectedId: ComponentId | null }> = ({
  preset,
  selectedId,
}) => {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(18, 14, 22));
  const lookAtTarget = useRef(new THREE.Vector3(0, 1, 0));

  useEffect(() => {
    if (preset === 'top') {
      targetPos.current.set(0, 32, 0.01);
      lookAtTarget.current.set(0, 0, 0);
    } else if (preset === 'ground') {
      targetPos.current.set(0, 2.2, 18);
      lookAtTarget.current.set(0, 1.8, 0);
    } else if (preset === 'driver') {
      targetPos.current.set(-16, 1.7, 13);
      lookAtTarget.current.set(0, 1.5, 2);
    } else if (preset === 'focus' && selectedId && COMPONENT_FOCUS[selectedId]) {
      const [fx, fy, fz] = COMPONENT_FOCUS[selectedId];
      targetPos.current.set(fx + 6, fy + 4.5, fz + 7);
      lookAtTarget.current.set(fx, fy, fz);
    } else {
      targetPos.current.set(20, 15, 22);
      lookAtTarget.current.set(0, 1, 0);
    }
    camera.position.copy(targetPos.current);
    camera.lookAt(lookAtTarget.current);
  }, [preset, selectedId, camera]);

  return null;
};

/**
 * Instanced 200 solar panels (20 x 10 grid) for high frame rates on student laptops.
 */
const InstancedSolarPanels: React.FC<{
  irradiance: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ irradiance, selected, onSelect }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 200;

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 20; col++) {
        const x = -9.5 + col * 1.0;
        const z = -4.2 + row * 0.9;
        dummy.position.set(x, 4.75 + row * 0.04, z);
        dummy.rotation.set(-0.14, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const emissiveIntensity = Math.min(0.45, (irradiance / 1000) * 0.45);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      name="SOLAR_ARRAY_01"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      castShadow
    >
      <boxGeometry args={[0.92, 0.05, 0.82]} />
      <meshStandardMaterial
        color={selected ? '#FACC15' : '#1E3A8A'}
        metalness={0.6}
        roughness={0.25}
        emissive="#38BDF8"
        emissiveIntensity={emissiveIntensity}
      />
    </instancedMesh>
  );
};

const EnergyFlowPulse: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  active: boolean;
  color: string;
  speedKw: number;
  reducedMotion: boolean;
}> = ({ start, end, active, color, speedKw, reducedMotion }) => {
  const pulseRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  const curve = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const mid = s.clone().lerp(e, 0.5);
    mid.y += 0.4;
    return new THREE.QuadraticBezierCurve3(s, mid, e);
  }, [start, end]);

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 16, 0.045, 6, false), [curve]);

  useFrame((_, delta) => {
    if (!pulseRef.current || !active || reducedMotion) return;
    const rate = Math.min(2.2, 0.4 + speedKw / 40);
    progressRef.current = (progressRef.current + delta * rate) % 1;
    const pos = curve.getPointAt(progressRef.current);
    pulseRef.current.position.copy(pos);
  });

  if (!active) return null;

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.55} />
      </mesh>
      {!reducedMotion && (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#F8FAFC" emissive={color} emissiveIntensity={1.5} />
        </mesh>
      )}
    </group>
  );
};

const EvVehicleMesh: React.FC<{
  session: VehicleSession;
  targetPos: [number, number, number];
  reducedMotion: boolean;
}> = ({ session, targetPos, reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const currentPos = useRef(new THREE.Vector3(targetPos[0], 0, 16));

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const dest = new THREE.Vector3(...targetPos);
    if (reducedMotion) {
      currentPos.current.copy(dest);
    } else {
      currentPos.current.lerp(dest, Math.min(1, delta * 2.5));
    }
    groupRef.current.position.copy(currentPos.current);
  });

  const length = session.category === 'suv' ? 3.8 : session.category === 'sedan' ? 3.9 : 3.4;

  return (
    <group ref={groupRef} position={[targetPos[0], 0, 16]}>
      {/* Chassis */}
      <RoundedBox args={[1.75, 0.72, length]} radius={0.14} position={[0, 0.55, 0]} castShadow>
        <meshStandardMaterial color={session.colorHex} metalness={0.55} roughness={0.3} />
      </RoundedBox>
      {/* Cabin */}
      <RoundedBox args={[1.45, 0.58, length * 0.52]} radius={0.12} position={[0, 1.12, -0.15]} castShadow>
        <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.15} />
      </RoundedBox>
      {/* Wheels */}
      {[
        [-0.85, 0.3, 1.1],
        [0.85, 0.3, 1.1],
        [-0.85, 0.3, -1.1],
        [0.85, 0.3, -1.1],
      ].map((wp, i) => (
        <mesh key={i} position={wp as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.3, 0.22, 14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.8} />
        </mesh>
      ))}
      {/* Floating SOC Tag */}
      <Html position={[0, 1.95, 0]} center distanceFactor={16}>
        <div className="pointer-events-none whitespace-nowrap rounded-md border border-slate-700 bg-[#0B1120]/90 px-2 py-0.5 text-[10px] font-semibold text-[#F8FAFC] shadow">
          {session.id} • {session.currentSoc.toFixed(0)}%{' '}
          {session.status === 'CHARGING' && (
            <span className="text-[#10B981]">⚡{session.currentPowerKw.toFixed(1)}kW</span>
          )}
        </div>
      </Html>
    </group>
  );
};

export const StationScene3D: React.FC<StationScene3DProps> = ({
  state,
  selectedId,
  onSelect,
  cameraPreset,
  modelMode,
  quality,
  reducedMotion,
}) => {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return <StationFallback2D state={state} selectedId={selectedId} onSelect={onSelect} />;
  }

  const pb = state.powerBalance;
  const isDay = pb.solarIrradianceWm2 > 50;
  const cloudFactor = state.weather.cloudCoverPercent / 100;
  const sunIntensity = isDay ? Math.max(0.45, (1 - cloudFactor * 0.6) * 1.8) : 0.25;
  const skyColor = isDay ? (cloudFactor > 0.65 ? '#334155' : '#0F172A') : '#050814';
  const dpr: [number, number] = quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.5] : [1, 2];

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120]">
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120]/85 px-2.5 py-1 text-[11px] text-[#94A3B8] backdrop-blur">
        <span className="h-2 w-2 rounded-full bg-[#10B981]" />
        <span>Mode: {modelMode.toUpperCase()}</span>
        <span>•</span>
        <span>{isDay ? 'Daylight' : 'Night'} ({pb.solarIrradianceWm2} W/m²)</span>
      </div>

      <Canvas shadows={quality !== 'low'} dpr={dpr} camera={{ position: [20, 15, 22], fov: 45 }}>
        <color attach="background" args={[skyColor]} />
        <fog attach="fog" args={[skyColor, 35, 85]} />

        <ambientLight intensity={isDay ? 0.55 : 0.3} />
        <directionalLight
          position={[18, 26, 12]}
          intensity={sunIntensity}
          color={isDay ? '#FEF3C7' : '#93C5FD'}
          castShadow={quality !== 'low'}
        />

        <CameraRig preset={cameraPreset} selectedId={selectedId} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2 - 0.05} />

        {/* STATION_BASE (40m x 25m = 1,000 m²) */}
        <mesh
          name="STATION_BASE"
          position={[0, -0.05, 2]}
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect('STATION_BASE');
          }}
        >
          <boxGeometry args={[40, 0.1, 25]} />
          <meshStandardMaterial
            color={selectedId === 'STATION_BASE' ? '#1E293B' : '#111827'}
            roughness={0.9}
          />
        </mesh>

        {/* Access Road & Entrance/Exit Gates */}
        <mesh position={[0, 0.01, 10.5]} receiveShadow>
          <boxGeometry args={[36, 0.02, 5.5]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        <mesh
          name="ENTRANCE_GATE"
          position={[-16, 1.2, 10.5]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('ENTRANCE_GATE');
          }}
        >
          <boxGeometry args={[0.4, 2.4, 4.5]} />
          <meshStandardMaterial color={selectedId === 'ENTRANCE_GATE' ? '#FACC15' : '#10B981'} />
        </mesh>
        <mesh
          name="EXIT_GATE"
          position={[16, 1.2, 10.5]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('EXIT_GATE');
          }}
        >
          <boxGeometry args={[0.4, 2.4, 4.5]} />
          <meshStandardMaterial color={selectedId === 'EXIT_GATE' ? '#FACC15' : '#38BDF8'} />
        </mesh>

        {/* SOLAR_CANOPY_01 Pillars & Frame */}
        <group
          name="SOLAR_CANOPY_01"
          onClick={(e) => {
            e.stopPropagation();
            onSelect('SOLAR_CANOPY_01');
          }}
        >
          {[
            [-9.5, 2.25, -4],
            [0, 2.25, -4],
            [9.5, 2.25, -4],
            [-9.5, 2.25, 4],
            [0, 2.25, 4],
            [9.5, 2.25, 4],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos as [number, number, number]} castShadow>
              <cylinderGeometry args={[0.16, 0.2, 4.5, 10]} />
              <meshStandardMaterial color={selectedId === 'SOLAR_CANOPY_01' ? '#FACC15' : '#475569'} metalness={0.7} />
            </mesh>
          ))}
          <mesh position={[0, 4.55, 0]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[20.5, 0.14, 9.6]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} />
          </mesh>
        </group>

        {/* SOLAR_ARRAY_01 (200 Instanced Panels) */}
        <InstancedSolarPanels
          irradiance={pb.solarIrradianceWm2}
          selected={selectedId === 'SOLAR_ARRAY_01'}
          onSelect={() => onSelect('SOLAR_ARRAY_01')}
        />

        {/* BATTERY_BESS_01 */}
        <group
          name="BATTERY_BESS_01"
          position={[-14, 1.3, -5]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('BATTERY_BESS_01');
          }}
        >
          <RoundedBox args={[3.2, 2.6, 5.2]} radius={0.1} castShadow>
            <meshStandardMaterial
              color={selectedId === 'BATTERY_BESS_01' ? '#FACC15' : '#065F46'}
              metalness={0.4}
              roughness={0.4}
            />
          </RoundedBox>
          <Html position={[0, 1.8, 0]} center distanceFactor={18}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-[#0B1120]/90 px-2 py-0.5 text-[10px] font-semibold text-[#10B981] border border-[#10B981]/40">
              BESS {state.battery.socPercent.toFixed(1)}%
            </div>
          </Html>
        </group>

        {/* INVERTER_01 */}
        <mesh
          name="INVERTER_01"
          position={[-14, 1.0, 0.5]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect('INVERTER_01');
          }}
        >
          <boxGeometry args={[1.8, 2.0, 2.2]} />
          <meshStandardMaterial color={selectedId === 'INVERTER_01' ? '#FACC15' : '#334155'} metalness={0.6} />
        </mesh>

        {/* GRID_TRANSFORMER_01 */}
        <mesh
          name="GRID_TRANSFORMER_01"
          position={[-14, 1.1, 5.0]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect('GRID_TRANSFORMER_01');
          }}
        >
          <boxGeometry args={[2.2, 2.2, 2.4]} />
          <meshStandardMaterial
            color={
              selectedId === 'GRID_TRANSFORMER_01'
                ? '#FACC15'
                : pb.gridAvailable
                ? '#0284C7'
                : '#991B1B'
            }
            metalness={0.5}
          />
        </mesh>

        {/* CONTROL_ROOM, WAITING_AREA & SUN_CHARGE_SIGN */}
        <mesh
          name="CONTROL_ROOM"
          position={[14, 1.6, -4]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect('CONTROL_ROOM');
          }}
        >
          <boxGeometry args={[4.5, 3.2, 5.5]} />
          <meshStandardMaterial color={selectedId === 'CONTROL_ROOM' ? '#FACC15' : '#1E293B'} />
        </mesh>

        <mesh
          name="WAITING_AREA"
          position={[14, 1.2, 3]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect('WAITING_AREA');
          }}
        >
          <boxGeometry args={[4.2, 2.4, 5.0]} />
          <meshStandardMaterial color={selectedId === 'WAITING_AREA' ? '#FACC15' : '#334155'} transparent opacity={0.85} />
        </mesh>

        <group
          name="SUN_CHARGE_SIGN"
          position={[14, 2.2, 8.5]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('SUN_CHARGE_SIGN');
          }}
        >
          <mesh>
            <boxGeometry args={[0.3, 4.4, 2.6]} />
            <meshStandardMaterial color="#0B1120" emissive="#FACC15" emissiveIntensity={0.25} />
          </mesh>
          <Html position={[-0.25, 1.4, 0]} center distanceFactor={20}>
            <div className="pointer-events-none whitespace-nowrap rounded border border-[#FACC15]/60 bg-[#0B1120]/95 px-2.5 py-1 text-xs font-bold tracking-wider text-[#FACC15]">
              SUN CHARGE
            </div>
          </Html>
        </group>

        {/* 4 Chargers & 4 Parking Bays */}
        {state.chargers.map((charger, idx) => {
          const x = -7.5 + idx * 5.0;
          const isSelected = selectedId === charger.id;
          const statusColor =
            charger.status === 'CHARGING'
              ? '#10B981'
              : charger.status === 'FAULT'
              ? '#EF4444'
              : charger.status === 'DISABLED'
              ? '#475569'
              : '#38BDF8';

          return (
            <group key={charger.id}>
              {/* Parking Bay Pad */}
              <mesh
                name={charger.bayId}
                position={[x, 0.015, 2]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(charger.bayId);
                }}
              >
                <boxGeometry args={[3.4, 0.03, 5.4]} />
                <meshStandardMaterial
                  color={selectedId === charger.bayId ? '#334155' : '#0F172A'}
                  emissive={statusColor}
                  emissiveIntensity={charger.status === 'CHARGING' ? 0.25 : 0.05}
                />
              </mesh>

              {/* Charger Pedestal */}
              <group
                name={charger.id}
                position={[x, 1.0, -1.5]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(charger.id);
                }}
              >
                <RoundedBox args={[0.75, 2.0, 0.55]} radius={0.08} castShadow>
                  <meshStandardMaterial
                    color={isSelected ? '#FACC15' : '#1E293B'}
                    metalness={0.5}
                    roughness={0.35}
                  />
                </RoundedBox>
                <mesh position={[0, 0.35, 0.29]}>
                  <planeGeometry args={[0.5, 0.4]} />
                  <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.8} />
                </mesh>
              </group>

              {/* Charging Cable when active */}
              {charger.status === 'CHARGING' && (
                <EnergyFlowPulse
                  start={[x, 1.0, -1.2]}
                  end={[x, 0.65, 0.3]}
                  active
                  color="#10B981"
                  speedKw={charger.currentPowerKw}
                  reducedMotion={reducedMotion}
                />
              )}
            </group>
          );
        })}

        {/* EVs in Charging Bays or Waiting Bays */}
        {state.sessions
          .filter((s) => s.status !== 'COMPLETED' && s.status !== 'DEPARTING')
          .map((session) => {
            const pos = session.bayId
              ? BAY_POSITIONS[session.bayId]
              : WAITING_POSITIONS[session.waitingBayIndex ?? 0];
            if (!pos) return null;
            return (
              <EvVehicleMesh
                key={session.id}
                session={session}
                targetPos={pos}
                reducedMotion={reducedMotion}
              />
            );
          })}

        {/* Animated Energy Flow Pathways (driven strictly by backend PowerBalanceState) */}
        <EnergyFlowPulse
          start={[0, 4.4, 0]}
          end={[-14, 1.8, 0.5]}
          active={pb.solarAvailableKw > 0.5}
          color="#FACC15"
          speedKw={pb.solarAvailableKw}
          reducedMotion={reducedMotion}
        />
        <EnergyFlowPulse
          start={[-14, 1.5, 0.5]}
          end={[-14, 1.5, -5]}
          active={pb.batteryChargeKw > 0.5}
          color="#10B981"
          speedKw={pb.batteryChargeKw}
          reducedMotion={reducedMotion}
        />
        <EnergyFlowPulse
          start={[-14, 1.5, -5]}
          end={[0, 1.2, -1.5]}
          active={pb.batteryDischargeKw > 0.5}
          color="#10B981"
          speedKw={pb.batteryDischargeKw}
          reducedMotion={reducedMotion}
        />
        <EnergyFlowPulse
          start={[-14, 1.5, 5.0]}
          end={[0, 1.2, -1.5]}
          active={pb.gridImportKw > 0.5}
          color="#38BDF8"
          speedKw={pb.gridImportKw}
          reducedMotion={reducedMotion}
        />
        <EnergyFlowPulse
          start={[-14, 1.5, 0.5]}
          end={[0, 1.2, -1.5]}
          active={pb.chargersInputKw > 0.5}
          color="#FACC15"
          speedKw={pb.chargersInputKw}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
};
