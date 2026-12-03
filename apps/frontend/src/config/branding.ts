// Détecte automatiquement les fichiers déposés dans src/assets/branding
const files = import.meta.glob('../assets/branding/*.{png,jpg,jpeg,svg,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

function find(name: string): string | undefined {
  const key = Object.keys(files).find((k) => k.split('/').pop()!.toLowerCase().startsWith(name))
  return key ? files[key] : undefined
}

export const branding = {
  iit: find('logo-iit'),
  isb: find('logo-isb'),
  nau: find('logo-nau'), 
  campus: find('campus'),
}
