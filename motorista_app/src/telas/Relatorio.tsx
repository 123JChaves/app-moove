import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { Botao, EtiquetaDoTurno, Selo } from '../componentes';
import { plural, quantidade } from '../texto';
import { ChevronLeft, ChevronRight } from '../icones';
import api, { mensagemDeErro } from '../api';
import { deIso, horario, rotuloDoDia } from '../datas';
import { Relatorio as Dados, ViagemDoRelatorio } from '../tipos';
import { estilos, LARANJA, PRETO, VERDE } from '../tema';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Rotas realizadas (viagens) pelo motorista, por dia, com o valor de cada viagem. */
export default function Relatorio() {
  const [mes, setMes] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [dados, setDados] = useState<Dados | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [editando, setEditando] = useState<ViagemDoRelatorio | null>(null);
  const [valor, setValor] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const de = `${mes.getFullYear()}-${doisDigitos(mes.getMonth() + 1)}-01`;
    const fim = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
    const ate = `${fim.getFullYear()}-${doisDigitos(fim.getMonth() + 1)}-${doisDigitos(fim.getDate())}`;
    try { setDados((await api.get('/app-motorista/relatorio', { params: { de, ate } })).data); }
    catch (erro) { Alert.alert('Erro', mensagemDeErro(erro, 'Não foi possível carregar o relatório.')); }
    finally { setCarregando(false); }
  }, [mes]);

  useEffect(() => { carregar(); }, [carregar]);

  const abrir = (v: ViagemDoRelatorio) => {
    setEditando(v);
    setValor(v.valor === null ? '' : v.valor.toFixed(2).replace('.', ','));
  };

  const salvar = async () => {
    if (!editando) return;
    setSalvando(true);
    try {
      await api.put(`/app-motorista/viagens/${editando.id}/valor`, { valor: valor.trim() === '' ? null : valor });
      setEditando(null);
      await carregar();
    } catch (erro) { Alert.alert('Não deu certo', mensagemDeErro(erro, 'Confira o valor (ex.: 25,50).')); }
    finally { setSalvando(false); }
  };

  const mudarMes = (n: number) => setMes(atual => new Date(atual.getFullYear(), atual.getMonth() + n, 1));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={estilos.conteudo} refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} />}>
        <View style={estilos.navegacaoDeData}>
          <Pressable hitSlop={10} onPress={() => mudarMes(-1)}><ChevronLeft size={28} color={PRETO} strokeWidth={2.4} /></Pressable>
          <Text style={estilos.data}>{MESES[mes.getMonth()]} de {mes.getFullYear()}</Text>
          <Pressable hitSlop={10} onPress={() => mudarMes(1)}><ChevronRight size={28} color={PRETO} strokeWidth={2.4} /></Pressable>
        </View>

        {dados && (
          <View style={local.resumo}>
            <View style={{ flex: 1 }}>
              <Text style={local.rotulo}>Viagens</Text>
              <Text style={local.numero}>{dados.viagens}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={local.rotulo}>Passageiros</Text>
              <Text style={local.numero}>{dados.corridas}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={local.rotulo}>Total</Text>
              <Text style={local.numero}>{reais(dados.total)}</Text>
            </View>
          </View>
        )}
        {!!dados?.semValor && <Text style={local.alerta}>{quantidade(dados.semValor, 'viagem sem valor', 'viagens sem valor')}. Toque na viagem para registrar.</Text>}

        {!dados && carregando && <ActivityIndicator style={{ marginTop: 30 }} color="#111" />}
        {dados && dados.dias.length === 0 && <Text style={estilos.vazio}>Nenhuma rota realizada neste mês.</Text>}

        {dados?.dias.map(dia => (
          <View key={dia.data} style={estilos.cartao}>
            <View style={local.cabecalhoDia}>
              <Text style={estilos.bloco}>{rotuloDoDia(deIso(dia.data))}</Text>
              <Text style={[estilos.bloco, { color: VERDE }]}>{reais(dia.total)}</Text>
            </View>
            {dia.viagens.map(v => (
              <Pressable key={v.id} style={estilos.linha} onPress={() => abrir(v)}>
                <View style={{ flex: 1 }}>
                  {!!v.tipoDaRota && <View style={{ marginBottom: 4 }}><EtiquetaDoTurno tipo={v.tipoDaRota} /></View>}
                  <Text style={estilos.nome}>
                    {v.rota || 'Sem rota'} · {v.tipoTurno === 'IDA' ? 'Ida' : 'Volta'}{v.dividida ? ` · Viagem ${v.numero}` : ''}
                  </Text>
                  <Text style={estilos.detalhe}>
                    {v.passageiros.map(p => `${p.nome}${p.horarioEmbarque ? ` (${horario(p.horarioEmbarque)})` : ''}${p.naoCompareceu ? ' – não estava' : ''}`).join(', ')}
                  </Text>
                </View>
                <Text style={[local.valor, v.valor === null && { color: '#BBB' }]}>{v.valor === null ? 'R$ —' : reais(v.valor)}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal visible={!!editando} transparent animationType="fade" onRequestClose={() => setEditando(null)}>
        <KeyboardAvoidingView behavior="padding" style={local.fundo}>
          <View style={local.caixa}>
            <Text style={estilos.bloco}>Valor da viagem</Text>
            <Text style={estilos.detalhe}>
              {editando?.rota || 'Sem rota'} · {editando?.tipoTurno === 'IDA' ? 'Ida' : 'Volta'}{editando?.dividida ? ` · Viagem ${editando.numero}` : ''} · {quantidade(editando?.passageiros.length ?? 0, 'passageiro', 'passageiros')}
            </Text>
            <TextInput style={local.campo} value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="Ex.: 25,50" placeholderTextColor="#BBB" autoFocus />
            <Text style={estilos.nota}>Deixe vazio para apagar o valor.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Botao titulo="Cancelar" tipo="secundario" onPress={() => setEditando(null)} style={{ flex: 1 }} />
              <Botao titulo="Salvar" onPress={salvar} carregando={salvando} style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const local = StyleSheet.create({
  resumo: { flexDirection: 'row', backgroundColor: '#F8F9FA', borderRadius: 12, padding: 14 },
  rotulo: { fontSize: 11, color: '#999', fontWeight: '800', textTransform: 'uppercase' },
  numero: { fontSize: 20, fontWeight: '900', color: PRETO, marginTop: 2 },
  alerta: { backgroundColor: '#FFF3E0', color: LARANJA, fontSize: 12, padding: 8, borderRadius: 8, marginTop: 10 },
  cabecalhoDia: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  valor: { fontSize: 15, fontWeight: '800', color: PRETO, marginLeft: 10 },
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  caixa: { backgroundColor: '#FFF', borderRadius: 14, padding: 20 },
  campo: { borderWidth: 1, borderColor: '#94A3B8', borderRadius: 10, padding: 12, fontSize: 20, fontWeight: '800', color: PRETO, marginTop: 12 },
});
