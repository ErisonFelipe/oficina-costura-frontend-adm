/**
 * Normaliza um nome para comparação: sem acento, minúsculo, espaços únicos.
 * "  Fátima  Souza " → "fatima souza"
 */
export function normalizeName(name: string | null | undefined): string {
  return (name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Retorna o único item com nome idêntico (normalizado), ou null se 0 ou vários. */
export function findExactByName<T extends { name: string }>(
  items: T[],
  name: string
): T | null {
  const alvo = normalizeName(name);
  if (!alvo) return null;
  const iguais = items.filter((i) => normalizeName(i.name) === alvo);
  return iguais.length === 1 ? iguais[0] : null;
}

/** "11958253362" → "(11) 95825-3362"; mantém o original se não reconhecer. */
export function formatPhoneBR(phone: string | null | undefined): string {
  if (!phone) return '';
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return phone;
}
