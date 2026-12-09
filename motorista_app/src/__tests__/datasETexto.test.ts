import { deIso, diaMesCurto, horario, horarioCompleto, iso, mascaraDeHorario, rotuloDoDia, somarDias } from '../datas';
import { juntarNomes, plural, quantidade } from '../texto';

describe('Horário de embarque', () => {
  it('máscara: só números e o "h" entra sozinho', () => {
    expect(mascaraDeHorario('0')).toBe('0');
    expect(mascaraDeHorario('03')).toBe('03');
    expect(mascaraDeHorario('035')).toBe('03h5');
    expect(mascaraDeHorario('0350')).toBe('03h50');
    expect(mascaraDeHorario('03h50')).toBe('03h50');
    expect(mascaraDeHorario('035099')).toBe('03h50');
    expect(mascaraDeHorario('03:50')).toBe('03h50');
    expect(mascaraDeHorario(null)).toBe('');
  });
  it('completo só com quatro números válidos', () => {
    expect(horarioCompleto('03h50')).toBe(true);
    expect(horarioCompleto('23h59')).toBe(true);
    expect(horarioCompleto('24h00')).toBe(false);
    expect(horarioCompleto('03h60')).toBe(false);
    expect(horarioCompleto('03h5')).toBe(false);
    expect(horarioCompleto('')).toBe(false);
    expect(horarioCompleto(null)).toBe(false);
  });
  it('horário do servidor "HH:MM" aparece como "HHhMM"', () => {
    expect(horario('04:00')).toBe('04h00');
    expect(horario(null)).toBe('');
  });
});

describe('Datas do app', () => {
  it('iso e deIso são inversos e não sofrem com fuso', () => {
    expect(iso(deIso('2026-12-31'))).toBe('2026-12-31');
    expect(iso(deIso('2026-12-31T22:00:00.000Z'))).toBe('2026-12-31');
  });
  it('soma de dias e rótulos', () => {
    expect(iso(somarDias(new Date(2026, 11, 31), 1))).toBe('2027-01-01');
    expect(rotuloDoDia(new Date(2026, 11, 9))).toBe('Quarta 09/12');
    expect(diaMesCurto('2026-12-09')).toBe('09/12');
  });
});

describe('Texto (singular/plural)', () => {
  it('concorda com a quantidade', () => {
    expect(plural(1, 'Embarque', 'Embarques')).toBe('Embarque');
    expect(plural(2, 'Embarque', 'Embarques')).toBe('Embarques');
    expect(quantidade(0, 'passageiro', 'passageiros')).toBe('0 passageiros');
    expect(juntarNomes(['Ana', 'Bia', 'Caio'])).toBe('Ana, Bia e Caio');
    expect(juntarNomes([])).toBe('');
  });
});
