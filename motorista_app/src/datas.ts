const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const somarDias = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
export const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const deIso = (texto: string) => { const [a, m, d] = texto.slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d); };
export const rotuloDoDia = (d: Date) => `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
export const diaMesCurto = (texto: string) => texto.slice(8, 10) + '/' + texto.slice(5, 7);
export const horario = (h: string | null) => (h ? h.replace(':', 'h') : '');
