import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import api, { mensagemDeErro } from '../api';
import { diaMesCurto, iso } from '../datas';
import { Corrida, MeuDia as Dia, MinhaRota, MinhaViagem, Turno } from '../tipos';
import { CORES, estilos } from '../tema';
import { BarraInferior, Botao, EtiquetaDoTurno, Selo } from '../componentes';
import { ClipboardList, Ellipsis, LockOpen, Megaphone, Undo2 } from '../icones';
import { plural, quantidade } from '../texto';
import ItemDaCorrida from './ItemDaCorrida';
import { marcarTodos as marcarTodosDaRota, naoAvisadas as faltamAvisar, numerosDasViagens, todasAsCorridas } from '../regras';

const SITUACAO: Record<MinhaRota['situacao'], { texto: string; tom: 'info' | 'sucesso' | 'alerta' }> = {
  RESPONSAVEL: { texto: 'Sua rota', tom: 'info' },
  ASSUMIDA: { texto: 'Rota confirmada', tom: 'sucesso' },
  LIBERADA: { texto: 'Você liberou', tom: 'alerta' },
};

/**
 * Rotas e corridas do motorista no dia e turno (ida ou volta): confirmar, avisar no grupo
 * ou liberar passageiros (um, vários ou todos), liberar a rota toda e abrir o bloquinho.
 */
export default function MeuDia({ data, turno, abrirEmbarques, abrirBloquinho, abrirLiberar, abrirBloquinhoDaViagem }: {
  data: Date;
  turno: Turno;
  abrirEmbarques: (dataIso: string, ids?: number[]) => void;
  abrirBloquinho: (rotaId: number, dataIso: string, titulo: string, viagem?: number) => void;
  abrirLiberar: (rotaId: number, titulo: string) => void;
  abrirBloquinhoDaViagem: (viagemId: number, titulo: string) => void;
}) {
  const [dia, setDia] = useState<Dia | null>(null);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [escolhendoViagem, setEscolhendoViagem] = useState<MinhaViagem[] | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDia((await api.get('/app-motorista/dia', { params: { data: iso(data), turno } })).data);
      setMarcadas(new Set());
    } catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar o seu dia.')); }
    finally { setCarregando(false); }
  }, [data, turno]);

  useEffect(() => { carregar(); }, [carregar]);

  const alternar = (id: number) => setMarcadas(atual => {
    const nova = new Set(atual);
    nova.has(id) ? nova.delete(id) : nova.add(id);
    return nova;
  });

  const executar = async (rota: string, corpo: object, sucesso: string) => {
    setEnviando(true);
    try {
      setDia((await api.post(rota, corpo)).data);
      setMarcadas(new Set());
      Alert.alert('Pronto', sucesso);
    } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Tente de novo.')); }
    finally { setEnviando(false); }
  };

  const ids = [...marcadas];
  const nomeDaRota = (item: MinhaRota) => `${(item.rota.ordem || '').trim()} · ${turno === 'IDA' ? 'Ida' : 'Volta'}`;

  /** Quem liberou a rota pode pegá-la de volta enquanto ninguém assumiu. */
  const pegarDeVolta = (item: MinhaRota) => Alert.alert('Pegar de volta', `Voltar a atender a ${(item.rota.ordem || '').trim()} neste dia, ida e volta? Os pedidos esperando voltam para você.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Pegar de volta', onPress: () => executar('/app-motorista/rotas/assumir', { rotaId: item.rota.id, data: item.dataViagem, escala: iso(data), turno }, 'A rota voltou para você. Avise os passageiros no grupo quando quiser.') },
  ]);

  /** Liberar: a rota toda, ou passageiros/endereços escolhidos. */
  const opcoesDeLiberar = (item: MinhaRota) => Alert.alert('Liberar', `O que liberar da ${(item.rota.ordem || '').trim()}?`, [
    { text: 'Passageiros ou endereços', onPress: () => abrirLiberar(item.rota.id, nomeDaRota(item)) },
    { text: 'Rota toda', style: 'destructive', onPress: () => liberarRota(item) },
  ], { cancelable: true });

  /** Bloquinho: com a rota dividida, escolhe a viagem. */
  const abrirBloquinhoDaRota = (item: MinhaRota) => {
    const numeros = numerosDasViagens(item);
    if (numeros.length <= 1) { abrirBloquinho(item.rota.id, item.dataViagem, nomeDaRota(item)); return; }
    Alert.alert('Bloquinho', 'De qual viagem?', numeros.slice(0, 3).map(n => ({
      text: `Viagem ${n}`, onPress: () => abrirBloquinho(item.rota.id, item.dataViagem, `${nomeDaRota(item)} · Viagem ${n}`, n),
    })), { cancelable: true });
  };

  const rotuloDaViagem = (v: MinhaViagem) => `${v.rotas.join(' + ')} · Viagem ${v.numero}`;

  /** Mais ações da seleção: liberar, nova viagem (pode juntar rotas diferentes), mover/compilar numa viagem. */
  const maisAcoes = () => Alert.alert(plural(ids.length, 'Passageiro marcado', 'Passageiros marcados'), quantidade(ids.length, 'passageiro', 'passageiros'), [
    { text: 'Liberar', style: 'destructive', onPress: liberar },
    { text: 'Nova viagem', onPress: () => executar('/app-motorista/corridas/separar', { ids }, 'Nova viagem criada, com bloquinho e valor próprios.') },
    { text: 'Mover para viagem…', onPress: escolherViagem },
  ], { cancelable: true });

  /** Compilar: escolhe a viagem de destino (mesmo dia da corrida; até 4 endereços). */
  const escolherViagem = () => {
    const todas = todasAsCorridas(dia);
    const datas = new Set(todas.filter(c => marcadas.has(c.id)).map(c => c.dataViagem));
    const opcoes = (dia?.viagens ?? []).filter(v => datas.has(v.dataViagem));
    if (opcoes.length === 0) { Alert.alert('Sem viagem', 'Ainda não há viagem. Use "Nova viagem" ou avise os passageiros no grupo primeiro.'); return; }
    setEscolhendoViagem(opcoes);
  };

  const moverPara = (v: MinhaViagem) => {
    setEscolhendoViagem(null);
    executar('/app-motorista/corridas/mover', { ids, viagemId: v.id }, `${plural(ids.length, 'Passageiro movido', 'Passageiros movidos')} para ${rotuloDaViagem(v)}.`);
  };
  const marcarTodos = (corridas: Corrida[]) => setMarcadas(atual => marcarTodosDaRota(atual, corridas));

  /** Avisar no grupo = confirmar para os passageiros: abre a tela dos horários de embarque dos marcados. */
  const avisar = () => {
    abrirEmbarques(iso(data), ids);
    setMarcadas(new Set());
  };
  const liberar = () => Alert.alert(plural(ids.length, 'Liberar passageiro', 'Liberar passageiros'),
    `Abrir mão de ${quantidade(ids.length, 'passageiro', 'passageiros')}? ${plural(ids.length, 'Ele fica disponível', 'Eles ficam disponíveis')} para outro motorista, na ida e na volta.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Liberar', style: 'destructive', onPress: () => executar('/app-motorista/corridas/liberar', { ids }, `${plural(ids.length, 'Passageiro liberado', 'Passageiros liberados')}. Os outros motoristas foram avisados. Se ninguém assumir, você pode pegar de volta em Disponíveis.`) },
  ]);
  const liberarRota = (item: MinhaRota) => Alert.alert('Liberar a rota toda', `Abrir mão da ${(item.rota.ordem || '').trim()} neste dia, ida e volta? Os pedidos atuais e os próximos ficam disponíveis e não chegam mais para você.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Liberar rota', style: 'destructive', onPress: () => executar('/app-motorista/rotas/liberar', { rotaId: item.rota.id, data: item.dataViagem, escala: iso(data), turno }, 'Rota liberada. Os outros motoristas foram avisados. Se ninguém assumir, você pode pegar de volta em Disponíveis.') },
  ]);

  const lista = (corridas: Corrida[], foraDaRota = false) => {
    if (corridas.length === 0) return <Text style={estilos.vazio}>Nenhum pedido ainda.</Text>;
    const dividida = new Set(corridas.map(c => c.viagem?.numero ?? 1)).size > 1;
    const ordenadas = [...corridas].sort((a, b) => (a.viagem?.numero ?? 0) - (b.viagem?.numero ?? 0));
    return ordenadas.map(c => <ItemDaCorrida key={c.id} corrida={c} marcada={marcadas.has(c.id)} aoMarcar={() => alternar(c.id)} mostrarViagem={dividida} mostrarTurno={foraDaRota} />);
  };

  const naoAvisadas = faltamAvisar(dia);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        {!dia && carregando && <ActivityIndicator style={{ marginTop: 30 }} color={CORES.tinta} />}
        {dia && dia.rotas.length === 0 && dia.avulsas.length === 0 && (
          <Text style={estilos.vazio}>Você não tem rota nem corrida de {turno === 'IDA' ? 'ida' : 'volta'} nesta escala.</Text>
        )}

        {dia?.rotas.map(item => (
          <View key={item.rota.id} style={estilos.cartao}>
            <View style={local.cabecalho}>
              <EtiquetaDoTurno tipo={item.rota.tipo} />
              <Text style={local.quando}>{diaMesCurto(item.dataViagem)} · {item.rota.horario}</Text>
            </View>
            <Text style={local.rota}>{(item.rota.ordem || '').trim()}</Text>
            <Text style={estilos.detalhe}>{item.rota.nome}</Text>
            <Selo texto={SITUACAO[item.situacao].texto} tom={SITUACAO[item.situacao].tom} />
            {item.situacao === 'LIBERADA'
              ? <>
                  <Text style={estilos.vazio}>Os pedidos desta rota estão disponíveis. Se ninguém assumir, você pode pegar de volta.</Text>
                  <Botao titulo="Pegar a rota de volta" tipo="secundario" icone={Undo2} desativado={enviando}
                    onPress={() => pegarDeVolta(item)} />
                </>
              : <>
                  {item.corridas.length > 0 && (
                    <Pressable onPress={() => marcarTodos(item.corridas)} style={{ alignSelf: 'flex-end', paddingVertical: 6 }} hitSlop={6}>
                      <Text style={local.link}>{item.corridas.every(c => marcadas.has(c.id)) ? 'Desmarcar todos' : 'Marcar todos'}</Text>
                    </Pressable>
                  )}
                  {lista(item.corridas)}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <Botao titulo={numerosDasViagens(item).length > 1 ? 'Bloquinhos' : 'Bloquinho'} icone={ClipboardList} onPress={() => abrirBloquinhoDaRota(item)} desativado={enviando} style={{ flex: 1 }} />
                    <Botao titulo="Liberar" tipo="perigo" icone={LockOpen} onPress={() => opcoesDeLiberar(item)} desativado={enviando} style={{ flex: 1 }} />
                  </View>
                </>}
          </View>
        ))}

        {!!dia?.viagens.length && (
          <View style={estilos.cartao}>
            <Text style={estilos.bloco}>Minhas viagens</Text>
            {dia.viagens.map(v => (
              <View key={v.id} style={estilos.linha}>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nome}>{rotuloDaViagem(v)}</Text>
                  <Text style={estilos.detalhe}>
                    {quantidade(v.passageiros, 'passageiro', 'passageiros')} · {v.enderecos} de 4 {plural(v.enderecos, 'endereço', 'endereços')}
                  </Text>
                  {v.compilada && <Selo texto="Compilada" tom="info" />}
                </View>
                <Botao titulo="Bloquinho" tipo="secundario" icone={ClipboardList} onPress={() => abrirBloquinhoDaViagem(v.id, rotuloDaViagem(v))} style={{ paddingVertical: 8, minHeight: 38 }} />
              </View>
            ))}
          </View>
        )}

        {!!dia?.avulsas.length && (
          <View style={estilos.cartao}>
            <Text style={estilos.bloco}>{plural(dia.avulsas.length, 'Corrida avulsa', 'Corridas avulsas')}</Text>
            <Text style={estilos.detalhe}>Fora das suas rotas (assumidas ou atribuídas pelo admin). Marque e toque em Avisar no grupo para confirmar com o horário de embarque.</Text>
            {lista(dia.avulsas, true)}
          </View>
        )}

        {naoAvisadas.length > 0 && (
          <Botao titulo={`Avisar no grupo · ${quantidade(naoAvisadas.length, 'passageiro', 'passageiros')}`} icone={Megaphone} onPress={() => abrirEmbarques(iso(data), naoAvisadas.map(c => c.id))} style={{ marginTop: 16 }} />
        )}
      </ScrollView>

      <Modal visible={!!escolhendoViagem} transparent animationType="fade" onRequestClose={() => setEscolhendoViagem(null)}>
        <View style={local.fundoModal}>
          <View style={local.modal}>
            <Text style={estilos.bloco}>Mover para qual viagem?</Text>
            <Text style={estilos.nota}>Dá para juntar corridas de rotas diferentes (até 4 endereços por viagem).</Text>
            {(escolhendoViagem ?? []).map(v => (
              <Pressable key={v.id} style={estilos.linha} onPress={() => moverPara(v)}>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nome}>{rotuloDaViagem(v)}</Text>
                  <Text style={estilos.detalhe}>{quantidade(v.passageiros, 'passageiro', 'passageiros')} · {v.enderecos} de 4 {plural(v.enderecos, 'endereço', 'endereços')}</Text>
                </View>
              </Pressable>
            ))}
            <Botao titulo="Cancelar" tipo="secundario" onPress={() => setEscolhendoViagem(null)} style={{ marginTop: 12 }} />
          </View>
        </View>
      </Modal>

      {ids.length > 0 && (
        <BarraInferior>
          <Botao titulo={`Avisar no grupo (${ids.length})`} icone={Megaphone} onPress={avisar} carregando={enviando} style={{ flex: 2 }} />
          <Botao titulo="Mais" tipo="secundario" icone={Ellipsis} onPress={maisAcoes} desativado={enviando} style={{ flex: 1 }} />
        </BarraInferior>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quando: { fontSize: 12, fontWeight: '700', color: CORES.suave },
  rota: { fontSize: 18, fontWeight: '800', color: CORES.tinta, marginTop: 8 },
  link: { fontWeight: '700', color: CORES.info },
  fundoModal: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: CORES.cartao, borderRadius: 18, padding: 20 },
});
