const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const somarDias = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
export const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const deIso = (texto: string) => { const [a, m, d] = texto.slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d); };
export const rotuloDoDia = (d: Date) => `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
export const diaMesCurto = (texto: string) => texto.slice(8, 10) + '/' + texto.slice(5, 7);
export const horario = (h: string | null) => (h ? h.replace(':', 'h') : '');

/** Máscara do horário de embarque: só números, o "h" entra sozinho (0350 → 03h50). */
export const mascaraDeHorario = (texto: string | null): string => {
  const d = (texto || '').replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}h${d.slice(2)}` : d;
};

/** Horário completo e válido: quatro números, hora até 23 e minuto até 59. */
export const horarioCompleto = (texto: string | null): boolean => {
  const d = (texto || '').replace(/\D/g, '');
  return d.length === 4 && Number(d.slice(0, 2)) <= 23 && Number(d.slice(2)) <= 59;
};
