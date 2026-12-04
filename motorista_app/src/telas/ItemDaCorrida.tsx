import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Corrida } from '../tipos';
import { diaMesCurto, horario } from '../datas';
import { estilos, LARANJA, VERDE } from '../tema';

/** Passageiro com caixa de seleção (para confirmar, liberar ou assumir vários de uma vez). */
export default function ItemDaCorrida({ corrida, marcada, aoMarcar, mostrarConfirmacao = true }: {
  corrida: Corrida;
  marcada: boolean;
  aoMarcar: () => void;
  mostrarConfirmacao?: boolean;
}) {
  return (
    <TouchableOpacity style={estilos.linha} onPress={aoMarcar} activeOpacity={0.7}>
      <MaterialCommunityIcons name={marcada ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={marcada ? '#111' : '#BBB'} style={{ marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={estilos.nome}>{corrida.passageiro.nome}</Text>
        <Text style={estilos.detalhe}>
          {corrida.horarioDesejado ? `Chegada ${horario(corrida.horarioDesejado)}` : 'Sem horário de chegada'}
          {corrida.horarioEmbarque ? ` · embarque ${horario(corrida.horarioEmbarque)}` : ''}
          {corrida.rota ? ` · ${(corrida.rota.ordem || '').trim()}` : ''}
          {` · ${corrida.rota?.tipo === 'ROTA_MADRUGADA' ? '🌌' : '🌅'} ${diaMesCurto(corrida.dataViagem)}`}
        </Text>
        {!!corrida.passageiro.endereco && <Text style={estilos.detalhe}>📍 {corrida.passageiro.endereco}</Text>}
        {mostrarConfirmacao && (
          <Text style={[estilos.etiqueta, { color: corrida.confirmada ? VERDE : LARANJA }]}>
            {!corrida.confirmada ? '⏳ Falta confirmar' : corrida.avisada ? '📣 Confirmada e avisada no grupo' : '✅ Confirmada · falta avisar no grupo'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}
