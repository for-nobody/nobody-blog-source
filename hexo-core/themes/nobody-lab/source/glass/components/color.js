import { clamp } from '../optics/world.js';

export const seeds = {
  aquifer: { hue: 235, chroma: .155 },
  mineral: { hue: 164, chroma: .135 },
  ember: { hue: 36, chroma: .175 },
  slate: { hue: 232, chroma: .045 }
};

function linearRgb(lightness, chroma, hue) {
  const radians = hue * Math.PI / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (lightness - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (lightness - .0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s
  ];
}

export function deriveTone(seed, lightness, ratio = 1) {
  const { hue, chroma } = seeds[seed];
  let high = chroma * ratio;
  let low = 0;
  let rgb = linearRgb(lightness, high, hue);
  if (rgb.some(value => value < 0 || value > 1)) {
    for (let iteration = 0; iteration < 18; iteration++) {
      const probe = (low + high) / 2;
      const fit = linearRgb(lightness, probe, hue);
      if (fit.some(value => value < 0 || value > 1)) high = probe;
      else low = probe;
    }
    rgb = linearRgb(lightness, low, hue);
  }
  return '#' + rgb.map(value => Math.round(255 * clamp(value <= .0031308 ?
    12.92 * value : 1.055 * value ** (1 / 2.4) - .055, 0, 1)).toString(16).padStart(2, '0')).join('');
}

const roles = {
  primary: ['aquifer', .39], secondary: ['mineral', .38], tertiary: ['ember', .43],
  container: ['aquifer', .92, .26], surface: ['slate', .975, .36],
  ink: ['slate', .235, .82], secondaryInk: ['slate', .36, .85],
  outline: ['slate', .43], link: ['aquifer', .40], selected: ['aquifer', .32, .85],
  onSelected: ['slate', .985, .15], focus: ['aquifer', .30, .95], focusBase: ['slate', .99, .18],
  error: ['ember', .41, .80], errorSurface: ['ember', .945, .28],
  disabled: ['slate', .40, .58], disabledSurface: ['slate', .91, .36],
  pressed: ['aquifer', .85, .4], expanded: ['mineral', .875, .31]
};
export const functionColors = Object.fromEntries(Object.entries(roles).map(([role, tone]) => [role, deriveTone(...tone)]));

export function setFunctionColors(element) {
  for (const [role, value] of Object.entries(functionColors)) {
    element.style.setProperty('--optic-' + role.replace(/[A-Z]/g, match => '-' + match.toLowerCase()), value);
  }
}

export function environmentColors({ temperature, intensity, spectrum }) {
  const warm = clamp((6560 - temperature) / 1720, 0, 1);
  const lift = clamp(intensity, 0, 1.3);
  const balance = (spectrum.at(-1) - spectrum[0]) * .075;
  return {
    ambient: [211 + 35 * warm + 5 * lift, 226 + lift * 9, 242 - 23 * warm],
    rim: [62 + warm * 51 + 46 * balance, 105 + 27 * lift, 139 - warm * 31],
    dark: [24 + warm * 15, 42 + 7 * lift, 59 - warm * 12]
  };
}
