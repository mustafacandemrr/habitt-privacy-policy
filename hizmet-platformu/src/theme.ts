export const colors = {
  primary: '#1E9E6A',
  primaryDark: '#147A51',
  primaryLight: '#E3F5EC',
  accent: '#FF8A3D',
  background: '#F5F7F6',
  surface: '#FFFFFF',
  text: '#1B2420',
  textMuted: '#6B7772',
  border: '#E2E8E5',
  star: '#F5B301',
  danger: '#D64545',
};

export const radius = { sm: 8, md: 12, lg: 18, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export function formatPrice(value: number) {
  return `${value.toLocaleString('tr-TR')} ₺`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}
