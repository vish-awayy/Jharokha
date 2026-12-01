// Airline card styles for the partner concept. Colours only: no airline artwork is bundled.
// A partner (or the person pitching) adds the official logo file; it stays on the device.
// Every airline-styled card carries "Concept by Jharokha · not affiliated with <airline>".
window.JK_AIRLINES = {
  qatar:     { name: 'Qatar Airways', c1: '#5C0632', c2: '#22020F', accent: '#CDB38B', sample: { from: 'DOH', to: 'LHR', time: '07:45', ac: 'A359' } },
  swiss:     { name: 'Swiss',         c1: '#D8001A', c2: '#6E000D', accent: '#FFFFFF', sample: { from: 'ZRH', to: 'JFK', time: '13:05', ac: 'A333' } },
  delta:     { name: 'Delta',         c1: '#0A3D7A', c2: '#021631', accent: '#E3132C', sample: { from: 'ATL', to: 'CDG', time: '17:30', ac: 'A333' } },
  indigo:    { name: 'IndiGo',        c1: '#1D2FA8', c2: '#080F4A', accent: '#9AAAFF', sample: { from: 'DEL', to: 'BOM', time: '06:10', ac: 'A321' } },
  emirates:  { name: 'Emirates',      c1: '#C8102E', c2: '#4A0611', accent: '#D8B76E', sample: { from: 'DXB', to: 'JFK', time: '08:30', ac: 'A388' } },
  airfrance: { name: 'Air France',    c1: '#0B2A6B', c2: '#020C26', accent: '#EF2B35', sample: { from: 'CDG', to: 'HND', time: '23:15', ac: 'B77W' } },
  lufthansa: { name: 'Lufthansa',     c1: '#0A1F5E', c2: '#020A26', accent: '#FFB100', sample: { from: 'FRA', to: 'SFO', time: '13:30', ac: 'B748' } }
};
// ?airline=qatar themes the page (used by the widget inside a partner's app)
{
  const id = new URLSearchParams(location.search).get('airline'), a = window.JK_AIRLINES[id];
  if (a) { const s = document.documentElement.style; s.setProperty('--a1', a.c1); s.setProperty('--a2', a.c2); s.setProperty('--acc', a.accent); document.documentElement.classList.add('air'); }
}
