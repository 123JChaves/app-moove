import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Corrida } from '../tipos';
import { diaMesCurto, horario } from '../datas';
import { ComIcone, EtiquetaDoTurno, Marcador, Selo } from '../componentes';
import { CheckCheck, CircleDashed, MapPin } from '../icones';
import { CORES } from '../tema';
import { estilos } from '../tema';
import { selosDaCorrida } from '../regras';

/** Passageiro com marcação (para confirmar, avisar, liberar ou mover vários de uma vez). */
export default function ItemDaCorrida({ corrida, marcada, aoMarcar, mostrarConfirmacao = true, mostrarViagem = false, mostrarTurno = false }: {
  corrida: Corrida;
  marcada: boolean;
  aoMarcar: () => void;
  mostrarConfirmacao?: boolean;
  /** Rota dividida: mostra em qual viagem o passageiro está. */
  mostrarViagem?: boolean;
  /** Fora do cartão da rota: mostra tarde/madrugada e o dia. */
  mostrarTurno?: boolean;
}) {
  const detalhes = [
    corrida.horarioDesejado ? `Chegada ${horario(corrida.horarioDesejado)}` : 'Sem horário de chegada',
    corrida.horarioEmbarque ? `Embarque ${horario(corrida.horarioEmbarque)}` : null,
    corrida.rota ? (corrida.rota.ordem || '').trim() : null,
  ].filter(Boolean).join('  ·  ');
  return (
    <Pressable style={estilos.linha} onPress={aoMarcar}>
      <Marcador marcado={marcada} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={[estilos.nome, { flexShrink: 1 }]}>{corrida.passageiro.nome}</Text>
          {mostrarConfirmacao && (
            corrida.avisada ? <CheckCheck size={16} color={CORES.sucesso} strokeWidth={2.6} />
              : <CircleDashed size={15} color={CORES.alerta} strokeWidth={2.4} />
          )}
        </View>
        <Text style={estilos.detalhe}>{detalhes}</Text>
        {!!corrida.passageiro.endereco && <ComIcone icone={MapPin} texto={corrida.passageiro.endereco} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {mostrarTurno && <View style={{ marginTop: 6 }}><EtiquetaDoTurno tipo={corrida.rota?.tipo} /></View>}
          {mostrarTurno && <Selo texto={diaMesCurto(corrida.dataViagem)} />}
          {mostrarViagem && corrida.viagem && <Selo texto={`Viagem ${corrida.viagem.numero}`} tom="info" />}
          {selosDaCorrida(corrida).map(texto => <Selo key={texto} texto={texto} tom={texto.startsWith('Sem pedido') ? 'alerta' : 'info'} />)}
        </View>
      </View>
    </Pressable>
  );
}
