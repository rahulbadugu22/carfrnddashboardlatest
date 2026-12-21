import React, { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { INDIA_STATES, getDistricts } from '../config/indiaLocations';

export default function GeoFilter({ 
  selectedState, 
  onStateChange, 
  selectedZone, 
  onZoneChange,
  zoneLabel = "Zone",
  data = [], 
  stateField = 'state',
  zoneField = 'zone',
  useConfigOnly = false 
}) {

  const availableStates = useMemo(() => {
    if (useConfigOnly) {
      return INDIA_STATES.map(s => s.name).sort();
    }
    
    const statesFromData = data ? data.map(item => item[stateField]).filter(Boolean) : [];
    const configStates = INDIA_STATES.map(s => s.name);
    const uniqueStates = new Set([...configStates, ...statesFromData]);
    return Array.from(uniqueStates).sort();
  }, [data, stateField, useConfigOnly]);

  const availableZones = useMemo(() => {
    const configZones = selectedState !== 'ALL' 
      ? (getDistricts(selectedState)?.map(d => d.name) || []) 
      : [];

    if (useConfigOnly) {
      return configZones.sort();
    }

    let zonesFromData = [];
    if (data && data.length > 0) {
      if (selectedState === 'ALL') {
        zonesFromData = data.map(item => item[zoneField]).filter(Boolean);
      } else {
        zonesFromData = data
          .filter(item => item[stateField] === selectedState)
          .map(item => item[zoneField])
          .filter(Boolean);
      }
    }
    
    const uniqueZones = new Set([...configZones, ...zonesFromData]);
    return Array.from(uniqueZones).sort();
  }, [data, selectedState, stateField, zoneField, useConfigOnly]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8, borderLeft: '1px solid #E2E8F0', paddingLeft: 12, flexShrink: 0 }}>
      <MapPin size={15} color="#0B3C95" />
      <select
        value={selectedState}
        onChange={(e) => {
          onStateChange(e.target.value);
          onZoneChange('ALL');
        }}
        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.78rem', background: '#FFF', color: '#0F172A', fontWeight: 600, outline: 'none', maxWidth: 140, textOverflow: 'ellipsis' }}
      >
        <option value="ALL">All States</option>
        {availableStates.map(state => (
          <option key={state} value={state}>{state}</option>
        ))}
      </select>
      
      <select
        value={selectedZone}
        onChange={(e) => onZoneChange(e.target.value)}
        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.78rem', background: '#FFF', color: '#0F172A', fontWeight: 600, outline: 'none', maxWidth: 140, textOverflow: 'ellipsis' }}
      >
        <option value="ALL">All {zoneLabel}s</option>
        {availableZones.map(zone => (
          <option key={zone} value={zone}>{zone}</option>
        ))}
      </select>
    </div>
  );
}
