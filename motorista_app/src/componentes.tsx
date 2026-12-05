import React, { ReactNode, useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CORES, estilos } from './tema';
import { Check, LucideIcon } from './icones';

/** Tela que sobe com o teclado (no Android com edge-to-edge também). */
export function TelaComTeclado({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <KeyboardAvoidingView style={[estilos.tela, style]} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** Barra de ações presa embaixo, acima da barra de navegação do celular. */
export function BarraInferior({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[estilos.barraDeAcoes, { paddingBottom: Math.max(bottom, 12) }]}>{children}</View>;
}

type TipoDeBotao = 'primario' | 'secundario' | 'sucesso' | 'perigo';
const BOTOES: Record<TipoDeBotao, { fundo: string; texto: string; borda: string }> = {
  primario: { fundo: CORES.tinta, texto: '#FFF', borda: CORES.tinta },
  secundario: { fundo: CORES.cartao, texto: CORES.tinta, borda: '#94A3B8' },
  sucesso: { fundo: CORES.sucesso, texto: '#FFF', borda: CORES.sucesso },
  perigo: { fundo: '#FEF2F2', texto: CORES.perigo, borda: '#F87171' },
};

export function Botao({ titulo, onPress, tipo = 'primario', carregando, desativado, style, icone: Icone }: {
  titulo: string; onPress: () => void; tipo?: TipoDeBotao; carregando?: boolean; desativado?: boolean; style?: ViewStyle; icone?: LucideIcon;
}) {
  const cor = BOTOES[tipo];
  return (
    <Pressable onPress={onPress} disabled={desativado || carregando}
      style={({ pressed }) => [local.botao, { backgroundColor: cor.fundo, borderColor: cor.borda, opacity: desativado ? 0.45 : pressed ? 0.85 : 1 }, style]}>
      {carregando ? <ActivityIndicator color={cor.texto} /> : (
        <View style={local.conteudoBotao}>
          {Icone && <Icone size={17} color={cor.texto} strokeWidth={2.4} />}
          <Text style={[local.textoBotao, { color: cor.texto }]} numberOfLines={1}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

type Tom = 'sucesso' | 'alerta' | 'perigo' | 'info' | 'neutro';
const TONS: Record<Tom, { fundo: string; texto: string }> = {
  sucesso: { fundo: '#DCFCE7', texto: '#166534' },
  alerta: { fundo: '#FEF3C7', texto: '#92400E' },
  perigo: { fundo: '#FEE2E2', texto: '#991B1B' },
  info: { fundo: '#DBEAFE', texto: '#1E40AF' },
  neutro: { fundo: '#E2E8F0', texto: '#334155' },
};

/** Selo pequeno de situação (substitui os emojis). */
export function Selo({ texto, tom = 'neutro' }: { texto: string; tom?: Tom }) {
  return <Text style={[local.selo, { backgroundColor: TONS[tom].fundo, color: TONS[tom].texto }]}>{texto}</Text>;
}

/** Etiqueta do turno da rota: simples, mas marcante. */
export function EtiquetaDoTurno({ tipo }: { tipo?: string | null }) {
  const madrugada = tipo === 'ROTA_MADRUGADA';
  return (
    <Text style={[local.turno, madrugada ? { backgroundColor: '#0B1220', color: '#FFFFFF' } : { backgroundColor: '#F59E0B', color: '#1F1300' }]}>
      {madrugada ? 'MADRUGADA' : 'TARDE'}
    </Text>
  );
}

/** Chave Disponível / Indisponível com transição de cor. */
export function ChaveDisponivel({ ativo, aoMudar }: { ativo: boolean; aoMudar: (valor: boolean) => void }) {
  const progresso = useRef(new Animated.Value(ativo ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(progresso, { toValue: ativo ? 1 : 0, duration: 220, useNativeDriver: false }).start();
  }, [ativo, progresso]);
  const fundo = progresso.interpolate({ inputRange: [0, 1], outputRange: ['#DC2626', '#16A34A'] });
  const borda = progresso.interpolate({ inputRange: [0, 1], outputRange: ['#B91C1C', '#15803D'] });
  const bolinha = progresso.interpolate({ inputRange: [0, 1], outputRange: ['#FFFFFF', '#FFFFFF'] });
  const deslocamento = progresso.interpolate({ inputRange: [0, 1], outputRange: [3, 17] });
  return (
    <Pressable onPress={() => aoMudar(!ativo)} hitSlop={8}>
      <Animated.View style={[local.chave, { backgroundColor: fundo, borderColor: borda }]}>
        <Animated.View style={[local.trilho]}>
          <Animated.View style={[local.bolinha, { backgroundColor: bolinha, transform: [{ translateX: deslocamento }] }]} />
        </Animated.View>
        <Text style={[local.textoChave, { color: '#FFFFFF' }]}>{ativo ? 'Disponível' : 'Indisponível'}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Caixa de marcação com o check do Lucide. */
export function Marcador({ marcado }: { marcado: boolean }) {
  return (
    <View style={[local.marcador, marcado && { backgroundColor: CORES.tinta, borderColor: CORES.tinta }]}>
      {marcado && <Check size={15} color="#FFF" strokeWidth={3.2} />}
    </View>
  );
}

const local = StyleSheet.create({
  botao: { borderRadius: 12, borderWidth: 1, paddingVertical: 13, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  textoBotao: { fontWeight: '800', fontSize: 14 },
  selo: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', marginTop: 6 },
  turno: { alignSelf: 'flex-start', fontSize: 10, fontWeight: '900', letterSpacing: 1.2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  chave: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingVertical: 5, paddingLeft: 5, paddingRight: 12 },
  trilho: { width: 34, height: 20, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.25)', justifyContent: 'center' },
  bolinha: { width: 14, height: 14, borderRadius: 7 },
  textoChave: { fontSize: 12, fontWeight: '800' },
  marcador: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: '#94A3B8', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  conteudoBotao: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

/** Texto com ícone pequeno à esquerda (endereço, horário…). */
export function ComIcone({ icone: Icone, texto, cor = CORES.suave }: { icone: LucideIcon; texto: string; cor?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
      <Icone size={14} color={cor} strokeWidth={2.2} />
      <Text style={[estilos.detalhe, { marginTop: 0, color: cor, flexShrink: 1 }]}>{texto}</Text>
    </View>
  );
}
