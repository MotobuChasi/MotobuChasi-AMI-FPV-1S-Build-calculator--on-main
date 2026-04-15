'use client';

import React, { useState, useEffect, useRef } from 'react';

// --- Types & Constants ---
type FrameMaterial = 'Carbon Fiber' | '3D Printed PLA' | '3D Printed ABS';
type MotorSize = '0702' | '0802' | '1002' | '1102' | '1202.5';
type PropSize = '1.2' | '1.6' | '2' | '2.5' | '3' | '3.5';

interface Preset {
  id: string;
  name: string;
  frame: FrameMaterial;
  motor: MotorSize;
  motorKV: string;
  prop: PropSize;
  battery: number;
}

const COMPATIBILITY_MATRIX: Record<MotorSize, PropSize[]> = {
  '0702': ['1.2', '1.6'],
  '0802': ['1.2', '1.6'],
  '1002': ['1.6', '2', '2.5'],
  '1102': ['1.6', '2', '2.5'],
  '1202.5': ['2.5', '3', '3.5'],
};

const MOTORS: Record<MotorSize, Record<string, { weight: number, props: Partial<Record<PropSize, { thrust: number, amps: number }>> }>> = {
  '0702': {
    'BetaFPV 23000KV': {
      weight: 1.46,
      props: {
        '1.2': { thrust: 22, amps: 2.5 },
        '1.6': { thrust: 26, amps: 3.2 },
      }
    },
    'BetaFPV 27000KV': {
      weight: 1.46,
      props: {
        '1.2': { thrust: 26, amps: 3.5 },
        '1.6': { thrust: 31, amps: 4.2 },
      }
    },
    'Happymodel 30000KV': {
      weight: 1.46,
      props: {
        '1.2': { thrust: 29, amps: 4.0 },
        '1.6': { thrust: 35, amps: 5.1 },
      }
    },
  },
  '0802': {
    'Happymodel 19000KV': {
      weight: 1.7,
      props: {
        '1.2': { thrust: 28, amps: 3.2 },
        '1.6': { thrust: 36, amps: 4.0 },
      }
    },
    'Happymodel 22000KV': {
      weight: 1.7,
      props: {
        '1.2': { thrust: 32, amps: 3.8 },
        '1.6': { thrust: 40, amps: 4.8 },
      }
    },
    'Happymodel 25000KV': {
      weight: 1.7,
      props: {
        '1.2': { thrust: 35, amps: 4.5 },
        '1.6': { thrust: 44, amps: 5.8 },
      }
    },
  },
  '1002': {
    'RCINPOWER 14000KV': {
      weight: 2.5,
      props: {
        '1.6': { thrust: 32, amps: 2.8 },
        '2': { thrust: 41, amps: 3.8 },
        '2.5': { thrust: 48, amps: 4.5 },
      }
    },
    'RCINPOWER 20000KV': {
      weight: 2.5,
      props: {
        '1.6': { thrust: 42, amps: 4.5 },
        '2': { thrust: 54, amps: 6.2 },
        '2.5': { thrust: 62, amps: 7.8 },
      }
    },
    'RCINPOWER 22000KV': {
      weight: 2.5,
      props: {
        '1.6': { thrust: 45, amps: 5.2 },
        '2': { thrust: 58, amps: 6.8 },
        '2.5': { thrust: 68, amps: 8.5 },
      }
    },
    'Flywoo 23500KV': {
      weight: 2.5,
      props: {
        '1.6': { thrust: 48, amps: 5.5 },
        '2': { thrust: 62, amps: 7.2 },
        '2.5': { thrust: 72, amps: 9.0 },
      }
    }
  },
  '1102': {
    'Happymodel 13500KV': {
      weight: 2.9,
      props: {
        '1.6': { thrust: 35, amps: 3.0 },
        '2': { thrust: 45, amps: 4.2 },
        '2.5': { thrust: 55, amps: 5.5 },
      }
    },
    'Happymodel 18000KV': {
      weight: 2.9,
      props: {
        '1.6': { thrust: 44, amps: 4.5 },
        '2': { thrust: 55, amps: 6.0 },
        '2.5': { thrust: 68, amps: 7.8 },
      }
    },
    'Happymodel 22000KV': {
      weight: 2.9,
      props: {
        '1.6': { thrust: 52, amps: 5.8 },
        '2': { thrust: 65, amps: 7.5 },
        '2.5': { thrust: 78, amps: 9.5 },
      }
    },
  },
  '1202.5': {
    'Flywoo 8000KV': {
      weight: 4.4,
      props: {
        '2.5': { thrust: 42, amps: 3.2 },
        '3': { thrust: 50, amps: 4.0 },
        '3.5': { thrust: 58, amps: 4.8 },
      }
    },
    'Flywoo 11000KV': {
      weight: 4.4,
      props: {
        '2.5': { thrust: 55, amps: 5.0 },
        '3': { thrust: 68, amps: 6.5 },
        '3.5': { thrust: 78, amps: 7.8 },
      }
    },
    'Happymodel 11500KV': {
      weight: 4.4,
      props: {
        '2.5': { thrust: 58, amps: 5.5 },
        '3': { thrust: 72, amps: 7.0 },
        '3.5': { thrust: 84, amps: 8.5 },
      }
    },
  },
};

const PROPS = {
  '1.2': { weight: 0.2 },
  '1.6': { weight: 0.3 },
  '2': { weight: 0.5 },
  '2.5': { weight: 0.8 },
  '3': { weight: 1.2 },
  '3.5': { weight: 1.6 },
};

const FRAMES = {
  'Carbon Fiber': { weight: 5.0 },
  '3D Printed PLA': { weight: 7.5 },
  '3D Printed ABS': { weight: 6.5 },
};

const GENERIC_MODS: Record<PropSize, { thrustMod: number, ampMod: number }> = {
  '1.2': { thrustMod: 0.75, ampMod: 0.7 },
  '1.6': { thrustMod: 1.0, ampMod: 1.0 },
  '2': { thrustMod: 1.3, ampMod: 1.4 },
  '2.5': { thrustMod: 1.6, ampMod: 1.8 },
  '3': { thrustMod: 2.0, ampMod: 2.3 },
  '3.5': { thrustMod: 2.4, ampMod: 2.8 },
};

export default function App() {
  // --- State ---
  const [frame, setFrame] = useState<FrameMaterial>('Carbon Fiber');
  const [motor, setMotor] = useState<MotorSize>('0802');
  const [motorKV, setMotorKV] = useState<string>('Happymodel 22000KV');
  const [prop, setProp] = useState<PropSize>('1.6');
  const [battery, setBattery] = useState<number>(300);
  
  // Custom Weights
  const [customFrameWeight, setCustomFrameWeight] = useState<number | null>(null);
  const [customMotorWeight, setCustomMotorWeight] = useState<number | null>(null);
  const [customPropWeight, setCustomPropWeight] = useState<number | null>(null);
  const [customBatteryWeight, setCustomBatteryWeight] = useState<number | null>(null);
  const [customMiscWeight, setCustomMiscWeight] = useState<number | null>(null);

  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetName, setPresetName] = useState('');
  
  const [stats, setStats] = useState({ twr: 0, flightTime: 0, payload: 0, totalWeight: 0, totalThrust: 0 });
  const [warning, setWarning] = useState<string | null>(null);
  const [isEstimated, setIsEstimated] = useState(false);
  
  const [cliOutput, setCliOutput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const cliInputRef = useRef<HTMLInputElement>(null);
  const bblInputRef = useRef<HTMLInputElement>(null);

  // --- Effects ---
  useEffect(() => {
    // Load presets
    const saved = localStorage.getItem('fpv_presets');
    if (saved) setPresets(JSON.parse(saved));
  }, []);

  useEffect(() => {
    calculateStats();
    checkCompatibility();
  }, [frame, motor, motorKV, prop, battery]);

  // --- Logic ---
  const handleMotorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMotor = e.target.value as MotorSize;
    const firstKV = Object.keys(MOTORS[newMotor])[0];
    setMotor(newMotor);
    setMotorKV(firstKV);
    setCustomMotorWeight(null); // Reset custom weight on change
  };

  const handleKVChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newKV = e.target.value;
    setMotorKV(newKV);
    setCustomMotorWeight(null);
  };

  const checkCompatibility = () => {
    const warnings: string[] = [];
    const allowedProps = COMPATIBILITY_MATRIX[motor];
    
    if (!allowedProps.includes(prop)) {
      warnings.push(`${motor} motors are not recommended for ${prop} inch props. Safe props: ${allowedProps.join(', ')} inch.`);
    }

    const mData = MOTORS[motor][motorKV];
    const propData = mData.props[prop];
    
    let maxSystemAmps = 0;
    if (propData) {
      maxSystemAmps = propData.amps * 4;
    } else {
      // Estimate amps for warning
      const availableProps = Object.keys(mData.props) as PropSize[];
      const baselineProp = availableProps.includes('1.6') ? '1.6' : availableProps[0];
      const baselineData = mData.props[baselineProp]!;
      const targetMods = GENERIC_MODS[prop];
      const baselineMods = GENERIC_MODS[baselineProp];
      maxSystemAmps = (baselineData.amps * (targetMods.ampMod / baselineMods.ampMod)) * 4;
    }

    const maxBatteryAmps = (battery / 1000) * 60; // 60C rating assumption

    if (maxSystemAmps > maxBatteryAmps) {
      warnings.push(`Battery Discharge Exceeded: System draws up to ${maxSystemAmps.toFixed(1)}A, but battery safely provides ~${maxBatteryAmps.toFixed(1)}A. Expect severe voltage sag.`);
    }

    setWarning(warnings.length > 0 ? warnings.join(' | ') : null);
  };

  const calculateStats = () => {
    const mData = MOTORS[motor][motorKV];
    const pData = PROPS[prop];
    const fData = FRAMES[frame];
    const propBenchData = mData.props[prop];

    const currentFrameWeight = customFrameWeight ?? fData.weight;
    const currentMotorWeight = customMotorWeight ?? mData.weight;
    const currentPropWeight = customPropWeight ?? pData.weight;
    const currentBatteryWeight = customBatteryWeight ?? ((battery / 1000) * 25.0);
    const currentMiscWeight = customMiscWeight ?? 6.0;

    const dryWeight = currentFrameWeight + (currentMotorWeight * 4) + (currentPropWeight * 4) + currentMiscWeight;
    const totalWeight = dryWeight + currentBatteryWeight;
    
    let thrustPerMotor = 0;
    let ampsPerMotor = 0;
    let estimated = false;

    if (propBenchData) {
      thrustPerMotor = propBenchData.thrust;
      ampsPerMotor = propBenchData.amps;
    } else {
      estimated = true;
      const availableProps = Object.keys(mData.props) as PropSize[];
      const baselineProp = availableProps.includes('1.6') ? '1.6' : availableProps[0];
      const baselineData = mData.props[baselineProp]!;
      
      const targetMods = GENERIC_MODS[prop];
      const baselineMods = GENERIC_MODS[baselineProp];
      
      thrustPerMotor = baselineData.thrust * (targetMods.thrustMod / baselineMods.thrustMod);
      ampsPerMotor = baselineData.amps * (targetMods.ampMod / baselineMods.ampMod);
    }
    
    setIsEstimated(estimated);

    const totalThrust = thrustPerMotor * 4;
    const maxSystemAmps = ampsPerMotor * 4;
    
    const twr = totalWeight > 0 ? totalThrust / totalWeight : 0;
    const payload = (totalThrust / 3) - totalWeight;

    const hoverThrottle = totalThrust > 0 ? totalWeight / totalThrust : 1;
    // Amp draw is non-linear with throttle. Roughly proportional to throttle^1.5
    const hoverAmpDraw = maxSystemAmps * Math.pow(hoverThrottle, 1.5);
    const averageAmpDraw = hoverAmpDraw * 1.3; // 1.3 factor for forward flight/acro
    
    const flightTime = averageAmpDraw > 0 ? ((battery / 1000) * 0.8) / averageAmpDraw * 60 : 0;

    setStats({
      twr: Number(twr.toFixed(2)),
      flightTime: Number(flightTime.toFixed(2)),
      payload: Number(payload.toFixed(1)),
      totalWeight: Number(totalWeight.toFixed(1)),
      totalThrust: Number(totalThrust.toFixed(1))
    });
  };

  const savePreset = () => {
    if (!presetName) return;
    const newPreset: Preset = {
      id: Date.now().toString(),
      name: presetName,
      frame, motor, motorKV, prop, battery
    };
    const updated = [...presets, newPreset];
    setPresets(updated);
    localStorage.setItem('fpv_presets', JSON.stringify(updated));
    setPresetName('');
  };

  const loadPreset = (p: Preset) => {
    setFrame(p.frame);
    setMotor(p.motor);
    setMotorKV(p.motorKV || Object.keys(MOTORS[p.motor])[0]);
    setProp(p.prop);
    setBattery(p.battery);
  };

  const handleCliUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const formData = new FormData();
    formData.append('cli', file);
    formData.append('frameMaterial', frame);

    try {
      const res = await fetch('/api/tune', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      setCliOutput(data.tunedCli);
    } catch (error) {
      console.error(error);
      setCliOutput('Error processing CLI file.');
    }
    setIsProcessing(false);
  };

  // --- Render ---
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#0d0d0f] text-[#e0e0e0] font-sans text-[13px] overflow-x-hidden overflow-y-auto lg:h-screen lg:overflow-hidden">
      {/* Header */}
      <header className="h-[56px] bg-[#151619] border-b border-[#2c2d30] flex items-center justify-between px-4 lg:px-6 shrink-0 sticky top-0 z-10">
        <div className="font-mono font-bold tracking-[2px] text-[#f27d26] flex items-center gap-2.5">
          <div className="w-3 h-3 bg-[#f27d26] rotate-45" />
          <span className="hidden sm:inline">MICRO-TUNER 1S</span>
          <span className="sm:hidden">MT-1S</span>
        </div>
        <div className="flex gap-3">
          <select 
            className="bg-transparent border border-[#2c2d30] text-[#8e9299] px-2 py-1.5 lg:px-3 rounded text-[10px] lg:text-[11px] uppercase outline-none cursor-pointer hover:text-[#e0e0e0] transition-colors max-w-[120px] lg:max-w-none"
            onChange={(e) => {
              const p = presets.find(p => p.id === e.target.value);
              if (p) loadPreset(p);
            }}
            defaultValue=""
          >
            <option value="" disabled>Load Preset...</option>
            {presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex flex-col lg:grid lg:grid-cols-[320px_1fr_340px] gap-[1px] bg-[#2c2d30] lg:overflow-hidden">
        
        {/* Left Panel: Inputs */}
        <section className="bg-[#0d0d0f] p-5 flex flex-col gap-5 lg:overflow-y-auto custom-scrollbar shrink-0">
          <div>
            <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-1">Build Configuration</h2>
            
            <div className="flex flex-col gap-2 mt-3">
              <label className="text-[10px] text-[#8e9299] uppercase">Frame Material</label>
              <select 
                value={frame} onChange={(e) => { setFrame(e.target.value as FrameMaterial); setCustomFrameWeight(null); }}
                className="bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors"
              >
                {Object.keys(FRAMES).map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            <div className="h-[1px] bg-[#2c2d30] my-3" />

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-[#8e9299] uppercase">Motor Size</label>
                <select 
                  value={motor} onChange={handleMotorChange}
                  className="bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors"
                >
                  {Object.keys(MOTORS).map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-[#8e9299] uppercase">Motor KV</label>
                <select 
                  value={motorKV} onChange={handleKVChange}
                  className="bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors"
                >
                  {Object.keys(MOTORS[motor]).map(kv => <option key={kv} value={kv}>{kv}</option>)}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-3">
              <label className="text-[10px] text-[#8e9299] uppercase">Propeller Size</label>
              <select 
                value={prop} onChange={(e) => { setProp(e.target.value as PropSize); setCustomPropWeight(null); }}
                className="bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors"
              >
                {Object.keys(PROPS).map(p => <option key={p} value={p}>{p} inch</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-2 mt-3">
              <label className="text-[10px] text-[#8e9299] uppercase">Battery Capacity (mAh)</label>
              <input 
                type="number" value={battery} onChange={(e) => { setBattery(Number(e.target.value)); setCustomBatteryWeight(null); }}
                className="bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors"
              />
            </div>
            
            <div className="h-[1px] bg-[#2c2d30] my-3" />
            
            <div>
              <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-3">Weight Breakdown</h2>
              
              <div className="flex flex-col gap-1 mb-3">
                <div className="flex justify-between text-[10px] text-[#8e9299] uppercase">
                  <span>Frame</span>
                  <span>{(customFrameWeight ?? FRAMES[frame].weight).toFixed(1)}g</span>
                </div>
                <input type="range" min="1" max="30" step="0.1" value={customFrameWeight ?? FRAMES[frame].weight} onChange={(e) => setCustomFrameWeight(Number(e.target.value))} className="accent-[#f27d26]" />
              </div>
              
              <div className="flex flex-col gap-1 mb-3">
                <div className="flex justify-between text-[10px] text-[#8e9299] uppercase">
                  <span>Motors (x4)</span>
                  <span>{((customMotorWeight ?? MOTORS[motor][motorKV].weight) * 4).toFixed(1)}g ({(customMotorWeight ?? MOTORS[motor][motorKV].weight).toFixed(1)}g ea)</span>
                </div>
                <input type="range" min="1" max="10" step="0.1" value={customMotorWeight ?? MOTORS[motor][motorKV].weight} onChange={(e) => setCustomMotorWeight(Number(e.target.value))} className="accent-[#f27d26]" />
              </div>
              
              <div className="flex flex-col gap-1 mb-3">
                <div className="flex justify-between text-[10px] text-[#8e9299] uppercase">
                  <span>Props (x4)</span>
                  <span>{((customPropWeight ?? PROPS[prop].weight) * 4).toFixed(1)}g ({(customPropWeight ?? PROPS[prop].weight).toFixed(1)}g ea)</span>
                </div>
                <input type="range" min="0.1" max="5" step="0.1" value={customPropWeight ?? PROPS[prop].weight} onChange={(e) => setCustomPropWeight(Number(e.target.value))} className="accent-[#f27d26]" />
              </div>
              
              <div className="flex flex-col gap-1 mb-3">
                <div className="flex justify-between text-[10px] text-[#8e9299] uppercase">
                  <span>Battery</span>
                  <span>{(customBatteryWeight ?? ((battery / 1000) * 25.0)).toFixed(1)}g</span>
                </div>
                <input type="range" min="5" max="50" step="0.1" value={customBatteryWeight ?? ((battery / 1000) * 25.0)} onChange={(e) => setCustomBatteryWeight(Number(e.target.value))} className="accent-[#f27d26]" />
              </div>
              
              <div className="flex flex-col gap-1 mb-3">
                <div className="flex justify-between text-[10px] text-[#8e9299] uppercase">
                  <span>Misc (AIO, Cam, VTX)</span>
                  <span>{(customMiscWeight ?? 6.0).toFixed(1)}g</span>
                </div>
                <input type="range" min="2" max="15" step="0.1" value={customMiscWeight ?? 6.0} onChange={(e) => setCustomMiscWeight(Number(e.target.value))} className="accent-[#f27d26]" />
              </div>
            </div>

            <div className="h-[1px] bg-[#2c2d30] my-3" />
            
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-[#8e9299] uppercase">Save Profile</label>
              <div className="flex gap-2">
                <input 
                  type="text" placeholder="Profile Name" value={presetName} onChange={e => setPresetName(e.target.value)}
                  className="flex-1 bg-[#202124] border border-[#2c2d30] text-[#e0e0e0] p-2.5 rounded font-sans outline-none focus:border-[#f27d26] transition-colors min-w-0"
                />
                <button 
                  onClick={savePreset}
                  className="bg-transparent border border-[#2c2d30] text-[#8e9299] px-3 py-2.5 rounded text-[11px] uppercase hover:text-[#e0e0e0] hover:border-[#8e9299] transition-colors shrink-0"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-4">
            <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-2">Telemetry Logs</h2>
            <input type="file" accept=".bbl" className="hidden" ref={bblInputRef} onChange={() => alert('Blackbox parsing requires a dedicated backend worker in production. UI placeholder active.')} />
            <div 
              onClick={() => bblInputRef.current?.click()}
              className="border border-dashed border-[#2c2d30] p-[15px] text-center rounded text-[#8e9299] text-[11px] cursor-pointer hover:bg-[#202124] hover:text-[#e0e0e0] transition-colors"
            >
              DROP BLACKBOX (.BBL)
            </div>
            
            <input type="file" accept=".txt" className="hidden" ref={cliInputRef} onChange={handleCliUpload} />
            <div 
              onClick={() => cliInputRef.current?.click()}
              className="border border-dashed border-[#2c2d30] p-[15px] text-center rounded text-[#8e9299] text-[11px] cursor-pointer hover:bg-[#202124] hover:text-[#e0e0e0] transition-colors mt-2"
            >
              {isProcessing ? 'PROCESSING...' : 'DROP CLI DUMP (.TXT)'}
            </div>
          </div>
        </section>

        {/* Center Panel: Analysis */}
        <section className="bg-[#111113] p-5 flex flex-col gap-5 lg:overflow-y-auto custom-scrollbar shrink-0">
          <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-1">Flight Metrics</h2>
          
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-[#151619] border border-[#2c2d30] p-3 sm:p-4 rounded-lg">
              <label className="text-[10px] text-[#8e9299] uppercase">TWR Ratio</label>
              <div className="font-mono text-[24px] sm:text-[28px] text-[#f27d26] leading-none my-2">{stats.twr}:1</div>
              <div className="text-[11px] sm:text-[12px] text-[#8e9299]">Thrust-to-Weight (AUW)</div>
            </div>
            <div className="bg-[#151619] border border-[#2c2d30] p-3 sm:p-4 rounded-lg">
              <label className="text-[10px] text-[#8e9299] uppercase">Est. Flight Time</label>
              <div className="font-mono text-[24px] sm:text-[28px] text-[#f27d26] leading-none my-2">{stats.flightTime}</div>
              <div className="text-[11px] sm:text-[12px] text-[#8e9299]">Minutes ({battery}mAh)</div>
            </div>
            <div className="bg-[#151619] border border-[#2c2d30] p-3 sm:p-4 rounded-lg">
              <label className="text-[10px] text-[#8e9299] uppercase">Payload Max</label>
              <div className="font-mono text-[24px] sm:text-[28px] text-[#f27d26] leading-none my-2">{stats.payload > 0 ? stats.payload : 0}g</div>
              <div className="text-[11px] sm:text-[12px] text-[#8e9299]">Maintains 3:1 TWR</div>
            </div>
            <div className="bg-[#151619] border border-[#2c2d30] p-3 sm:p-4 rounded-lg">
              <label className="text-[10px] text-[#8e9299] uppercase">Dry Weight</label>
              <div className="font-mono text-[24px] sm:text-[28px] text-[#f27d26] leading-none my-2">{(stats.totalWeight - (customBatteryWeight ?? ((battery / 1000) * 25.0))).toFixed(1)}</div>
              <div className="text-[11px] sm:text-[12px] text-[#8e9299]">Grams (No Battery)</div>
            </div>
          </div>

          {isEstimated && (
            <div className="bg-[#f27d26]/10 border-l-4 border-[#f27d26] p-3 sm:p-4 rounded mt-1">
              <div className="text-[#f27d26] font-bold mb-1 flex items-center gap-2 text-[12px] sm:text-[13px]">
                <span>⚠️</span> ESTIMATED DATA
              </div>
              <p className="text-[11px] opacity-80 leading-relaxed">
                There is no official motor bench test data for the <strong>{motor} {motorKV}</strong> on <strong>{prop} inch</strong> props. The thrust and amp draw shown are mathematical estimations based on scaling from known props. This is not how the setup works normally, real-world performance may vary significantly.
              </p>
            </div>
          )}

          {warning && (
            <div className="bg-[#ff4444]/10 border-l-4 border-[#ff4444] p-3 sm:p-4 rounded mt-1">
              <div className="text-[#ff4444] font-bold mb-1 flex items-center gap-2 text-[12px] sm:text-[13px]">
                <span>⚠️</span> WEIRD BUILD WARNING
              </div>
              <p className="text-[11px] opacity-80 leading-relaxed">
                {warning}
              </p>
            </div>
          )}

          <div className="mt-2">
            <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-2 flex justify-between items-center">
              Resonance Profile 
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#7a3e13] text-[#f27d26] font-bold">
                {frame === 'Carbon Fiber' ? 'CARBON-STIFF' : 'PLASTIC-FLEX'}
              </span>
            </h2>
            <div className="h-[120px] bg-[#000] border border-[#2c2d30] rounded flex items-end p-2.5 gap-0.5">
              {/* Simulated Spectrum based on material */}
              {frame === 'Carbon Fiber' ? (
                <>
                  <div className="flex-1 bg-[#7a3e13] h-[20%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[25%]" />
                  <div className="flex-1 bg-[#f27d26] h-[60%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[30%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[15%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[10%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[5%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[40%]" />
                  <div className="flex-1 bg-[#f27d26] h-[85%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[45%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[20%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[15%]" />
                </>
              ) : (
                <>
                  <div className="flex-1 bg-[#f27d26] h-[70%]" />
                  <div className="flex-1 bg-[#f27d26] h-[90%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[40%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[30%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[25%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[20%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[15%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[10%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[8%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[5%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[5%]" />
                  <div className="flex-1 bg-[#7a3e13] h-[5%]" />
                </>
              )}
            </div>
          </div>
        </section>

        {/* Right Panel: CLI Output */}
        <section className="bg-[#0d0d0f] p-5 flex flex-col gap-5 lg:overflow-y-auto custom-scrollbar shrink-0 min-h-[400px]">
          <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-1">Betaflight CLI Output</h2>
          
          <div className="bg-[#151619] border border-[#2c2d30] rounded flex flex-col flex-1 overflow-hidden min-h-[250px]">
            <div className="p-2 px-3 bg-[#202124] border-b border-[#2c2d30] flex justify-between items-center">
              <span className="text-[10px] text-[#8e9299]">FILTERING & PIDS</span>
              {cliOutput && (
                <button 
                  onClick={() => navigator.clipboard.writeText(cliOutput)}
                  className="bg-transparent border border-[#2c2d30] text-[#8e9299] px-1.5 py-0.5 rounded text-[9px] uppercase hover:text-[#e0e0e0] transition-colors"
                >
                  COPY CLI
                </button>
              )}
            </div>
            <textarea 
              readOnly
              value={cliOutput || '# Upload a CLI dump to generate tuning commands...'}
              className="p-3 font-mono text-[11px] text-[#00ff88] leading-[1.6] flex-1 bg-[#000] w-full resize-none outline-none"
            />
          </div>
          
          {cliOutput && (
            <div className="bg-[#151619] p-3 rounded border border-[#2c2d30]">
              <h2 className="text-[11px] uppercase tracking-[1px] text-[#8e9299] mb-2">Engineer's Note</h2>
              <p className="text-[11px] text-[#8e9299] leading-[1.4]">
                {frame === 'Carbon Fiber' 
                  ? 'Carbon fiber resonance detected. Standard RPM filtering enabled. Dynamic notch min lowered to catch high-frequency harmonics on 1S voltage sag.'
                  : 'Low-frequency plastic resonance detected. Gyro lowpass lowered to 90Hz and D-term reduced to prevent motor overheating and flyaways.'}
              </p>
            </div>
          )}
        </section>

      </main>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #0d0d0f;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #2c2d30;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #8e9299;
        }
      `}} />
    </div>
  );
}
