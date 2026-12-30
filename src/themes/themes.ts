import type { ThemeConfig, ThemePresetId } from '../types/studio';

export interface ThemePalette {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  swatch: string;
  light: {
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentText: string;
    bg: string;
    panelAlt: string;
    desk: string;
    border: string;
    borderStrong: string;
  };
  dark: {
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentText: string;
    bg: string;
    panelAlt: string;
    desk: string;
    border: string;
    borderStrong: string;
  };
}

export const THEME_PRESETS: ThemePalette[] = [
  {
    id: 'rosa',
    name: 'Rosa pastel',
    swatch: '#E58FA8',
    light: {
      accent: '#DC7495',
      accentHover: '#CA5E80',
      accentSoft: '#FDEEF3',
      accentText: '#8A2D4B',
      bg: '#F7F3F5',
      panelAlt: '#FCF9FA',
      desk: '#ECE5E9',
      border: '#E6DCE2',
      borderStrong: '#D3C5CE',
    },
    dark: {
      accent: '#E995AE',
      accentHover: '#F2A9BF',
      accentSoft: 'rgba(233, 149, 174, 0.16)',
      accentText: '#F8CEDC',
      bg: '#181418',
      panelAlt: '#241E24',
      desk: '#120F13',
      border: '#352C35',
      borderStrong: '#4A3E4A',
    },
  },
  {
    id: 'lila',
    name: 'Lila',
    swatch: '#B590D6',
    light: {
      accent: '#9A70C4',
      accentHover: '#875CB3',
      accentSoft: '#F4EEFA',
      accentText: '#583280',
      bg: '#F5F3F8',
      panelAlt: '#FAF8FD',
      desk: '#E8E3EF',
      border: '#E1D9EB',
      borderStrong: '#CEC2DC',
    },
    dark: {
      accent: '#BA98DC',
      accentHover: '#CBB0E8',
      accentSoft: 'rgba(186, 152, 220, 0.16)',
      accentText: '#E2D0F5',
      bg: '#16141C',
      panelAlt: '#231F2C',
      desk: '#110F16',
      border: '#332C40',
      borderStrong: '#463D57',
    },
  },
  {
    id: 'lavanda',
    name: 'Lavanda',
    swatch: '#9294DC',
    light: {
      accent: '#7376CC',
      accentHover: '#5F62BA',
      accentSoft: '#EEEEFA',
      accentText: '#373A8C',
      bg: '#F3F4F9',
      panelAlt: '#F8F9FD',
      desk: '#E3E5F0',
      border: '#DADDEC',
      borderStrong: '#C5C9DE',
    },
    dark: {
      accent: '#999CE3',
      accentHover: '#B0B3EC',
      accentSoft: 'rgba(153, 156, 227, 0.16)',
      accentText: '#D2D4F7',
      bg: '#14151D',
      panelAlt: '#1F212E',
      desk: '#0F1016',
      border: '#2D3042',
      borderStrong: '#40455E',
    },
  },
  {
    id: 'cielo',
    name: 'Azul cielo',
    swatch: '#7BB5DF',
    light: {
      accent: '#5497C9',
      accentHover: '#4283B5',
      accentSoft: '#EAF4FC',
      accentText: '#235982',
      bg: '#F2F6F9',
      panelAlt: '#F8FBFD',
      desk: '#E2E9EF',
      border: '#D7E2EB',
      borderStrong: '#C1D1DE',
    },
    dark: {
      accent: '#82BBE3',
      accentHover: '#9ACAEC',
      accentSoft: 'rgba(130, 187, 227, 0.16)',
      accentText: '#CBE4F7',
      bg: '#13171C',
      panelAlt: '#1E242B',
      desk: '#0E1115',
      border: '#2C3540',
      borderStrong: '#3E4A58',
    },
  },
  {
    id: 'menta',
    name: 'Verde menta',
    swatch: '#72C2A1',
    light: {
      accent: '#49A37F',
      accentHover: '#3A8E6C',
      accentSoft: '#E8F7F0',
      accentText: '#1F6348',
      bg: '#F2F7F5',
      panelAlt: '#F8FCFA',
      desk: '#E1ECE7',
      border: '#D5E5DE',
      borderStrong: '#BDD4CA',
    },
    dark: {
      accent: '#7ACAA8',
      accentHover: '#94D7BB',
      accentSoft: 'rgba(122, 202, 168, 0.16)',
      accentText: '#C5ECDA',
      bg: '#131917',
      panelAlt: '#1D2724',
      desk: '#0E1311',
      border: '#2B3A35',
      borderStrong: '#3C5049',
    },
  },
  {
    id: 'crema',
    name: 'Amarillo crema',
    swatch: '#DCBC64',
    light: {
      accent: '#BA9432',
      accentHover: '#A37E22',
      accentSoft: '#FCF5E2',
      accentText: '#6F5512',
      bg: '#F8F6F1',
      panelAlt: '#FCFAF5',
      desk: '#ECE7DC',
      border: '#E5DEC9',
      borderStrong: '#D3C9AF',
    },
    dark: {
      accent: '#E2C36D',
      accentHover: '#ECCF82',
      accentSoft: 'rgba(226, 195, 109, 0.16)',
      accentText: '#F5E4B5',
      bg: '#191712',
      panelAlt: '#26231B',
      desk: '#13110D',
      border: '#383428',
      borderStrong: '#4D4737',
    },
  },
  {
    id: 'durazno',
    name: 'Durazno',
    swatch: '#E69F7B',
    light: {
      accent: '#CE7A52',
      accentHover: '#BA6740',
      accentSoft: '#FDEFE8',
      accentText: '#7D3E20',
      bg: '#F8F4F2',
      panelAlt: '#FCF9F7',
      desk: '#ECE4DF',
      border: '#E6DAD4',
      borderStrong: '#D4C3BA',
    },
    dark: {
      accent: '#EAA683',
      accentHover: '#F2B89A',
      accentSoft: 'rgba(234, 166, 131, 0.16)',
      accentText: '#F8D4C2',
      bg: '#191513',
      panelAlt: '#261F1C',
      desk: '#13100E',
      border: '#382F2B',
      borderStrong: '#4E413B',
    },
  },
  {
    id: 'neutro',
    name: 'Neutro',
    swatch: '#8A8D98',
    light: {
      accent: '#5B606E',
      accentHover: '#454956',
      accentSoft: '#EFF0F3',
      accentText: '#2F333C',
      bg: '#F3F4F6',
      panelAlt: '#F9FAFB',
      desk: '#E5E7EB',
      border: '#E0E2E7',
      borderStrong: '#C9CDD5',
    },
    dark: {
      accent: '#A1A6B5',
      accentHover: '#B8BDCB',
      accentSoft: 'rgba(161, 166, 181, 0.16)',
      accentText: '#E2E4EB',
      bg: '#151618',
      panelAlt: '#202226',
      desk: '#101113',
      border: '#2F3238',
      borderStrong: '#42464F',
    },
  },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 220, g: 116, b: 149 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function applyThemeToDocument(theme: ThemeConfig): void {
  const root = document.documentElement;
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const preset =
    THEME_PRESETS.find((t) => t.id === theme.preset) ?? THEME_PRESETS[0];
  const tokens = theme.mode === 'dark' ? preset.dark : preset.light;

  if (theme.preset === 'custom') {
    const { r, g, b } = hexToRgb(theme.customAccent);
    const soft =
      theme.mode === 'dark'
        ? `rgba(${r}, ${g}, ${b}, 0.18)`
        : theme.customSoft || `rgba(${r}, ${g}, ${b}, 0.14)`;
    const hover = `rgb(${Math.max(0, r - 18)}, ${Math.max(0, g - 18)}, ${Math.max(0, b - 18)})`;
    root.style.setProperty('--studio-accent', theme.customAccent);
    root.style.setProperty('--studio-accent-hover', hover);
    root.style.setProperty('--studio-accent-soft', soft);
    root.style.setProperty(
      '--studio-accent-text',
      theme.mode === 'dark' ? '#F5F2F8' : `rgb(${Math.max(0, r - 70)}, ${Math.max(0, g - 70)}, ${Math.max(0, b - 70)})`
    );
  } else {
    root.style.setProperty('--studio-accent', tokens.accent);
    root.style.setProperty('--studio-accent-hover', tokens.accentHover);
    root.style.setProperty('--studio-accent-soft', tokens.accentSoft);
    root.style.setProperty('--studio-accent-text', tokens.accentText);
  }

  root.style.setProperty('--studio-bg', tokens.bg);
  root.style.setProperty('--studio-panel-alt', tokens.panelAlt);
  root.style.setProperty('--studio-canvas-desk', tokens.desk);
  root.style.setProperty('--studio-border', tokens.border);
  root.style.setProperty('--studio-border-strong', tokens.borderStrong);
  root.style.setProperty(
    '--studio-panel',
    theme.mode === 'dark' ? '#1F1D24' : '#FFFFFF'
  );
  root.style.setProperty(
    '--studio-hover',
    theme.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(30,22,40,0.045)'
  );
  root.style.setProperty(
    '--studio-text',
    theme.mode === 'dark' ? '#F2EFF6' : '#26212C'
  );
  root.style.setProperty(
    '--studio-text-muted',
    theme.mode === 'dark' ? '#A79EB3' : '#6A6174'
  );

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      theme.preset === 'custom' ? theme.customAccent : tokens.accent
    );
  }
}
