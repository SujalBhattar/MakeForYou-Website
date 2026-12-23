// Scene colours, in the same green family as the page. Values are sRGB hex.
export const palettes = {
  light: {
    bg: '#e5e8ce', glow: '#fbfcee', shade: '#b9c4a2',
    glass: '#e6ecdc', frost: '#9dbb90', frostKernel: '#edf0d8', attenuation: '#86a07f', kernel: '#fbf7ea', kernelPower: 0.4, screenPower: 0.16, env: 1.0,
    liquidDeep: '#64835f', liquid: '#94ac88', liquidLight: '#f7f9e8', liquidAlpha: 1.0,
    shadow: '#4c6148', shadowPower: 0.42, caustic: '#fdfeee', causticPower: 0.55,
    flood: '#789575', floodDeep: '#7f9b7b', floodLight: '#a9bf9e', floodEdge: '#f1f4e0',
  },
  dark: {
    bg: '#0f1811', glow: '#2c4530', shade: '#0a110b',
    glass: '#ccd9c4', frost: '#4d7a4c', frostKernel: '#dde5c4', attenuation: '#6a8f66', kernel: '#f4f0dc', kernelPower: 0.75, screenPower: 0.3, env: 0.62,
    liquidDeep: '#1c3322', liquid: '#4b6f4d', liquidLight: '#d3e6c2', liquidAlpha: 0.85,
    shadow: '#050a06', shadowPower: 0.6, caustic: '#7fa87a', causticPower: 0.42,
    flood: '#263b2a', floodDeep: '#1c2f21', floodLight: '#304a33', floodEdge: '#9fbd95',
  },
};
