/** Concordância: singular com 1, plural com 0 ou mais. */
export const plural = (n: number, singular: string, pluralDaPalavra: string) => (n === 1 ? singular : pluralDaPalavra);
export const quantidade = (n: number, singular: string, pluralDaPalavra: string) => `${n} ${plural(n, singular, pluralDaPalavra)}`;
/** "A", "A e B", "A, B e C". */
export const juntarNomes = (nomes: string[]) =>
  nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
