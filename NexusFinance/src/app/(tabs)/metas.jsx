import { AreaTeclado, RolagemFormulario, CampoFormulario } from "../../componentes/LayoutFormulario";
import AbasLista from '../../componentes/AbasLista';
import Paginacao from '../../componentes/Paginacao';
import React, { useCallback, useRef, useState } from 'react';
import { FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
import CampoData from '../../componentes/CampoData';
import { dataParaIso, formatarEntradaData } from '../../servicos/entradaData.mjs';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import Icon from '@expo/vector-icons/MaterialIcons';
import BarraNavegacao from "../../componentes/BarraNavegacao";
import { CartaoAnimado, TelaAnimada } from "../../componentes/TelaAnimada";
import { useEstilosApp } from "../../style/style";
import { apiAutenticada, formatarReais } from "../../servicos/financeiro";
function valorParaInput(valor) {
  return Number(valor || 0).toFixed(2).replace('.', ',');
}
function moedaParaNumero(valor) {
  const texto = String(valor ?? '').trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (!texto) return Number.NaN;
  if (texto.includes(',')) {
    return Number(texto.replace(/\./g, '').replace(',', '.'));
  }

  // A máscara brasileira produz valores inteiros como "R$ 1.000".
  // Nesse caso o ponto é separador de milhar, não casa decimal.
  if (/^\d{1,3}(?:\.\d{3})+$/.test(texto)) {
    return Number(texto.replace(/\./g, ''));
  }
  return Number(texto);
}
const ABAS = ['Em andamento', 'Concluídas', 'Reta final'];
const LIMITE = 5;

function progresso(meta) {
  return meta.objetivo > 0 ? Math.min(meta.atual / meta.objetivo * 100, 100) : 0;
}

function concluida(meta) {
  return meta.status !== 'cancelada' && (meta.status === 'concluida' || progresso(meta) >= 100);
}

function acompanhamento(meta) {
  const restanteCentavos = Math.max(0, Math.round((Number(meta.objetivo) - Number(meta.atual)) * 100));
  if (restanteCentavos === 0) return { tipo: 'concluida', restante: 0, diario: 0 };
  if (!meta.prazo || meta.dias === null || meta.dias === undefined) return { tipo: 'sem_prazo', restante: restanteCentavos / 100 };
  const dias = Number(meta.dias);
  if (!Number.isFinite(dias)) return { tipo: 'sem_prazo', restante: restanteCentavos / 100 };
  if (dias < 0) return { tipo: 'prazo_vencido', restante: restanteCentavos / 100 };
  return { tipo: 'diario', restante: restanteCentavos / 100, diario: Math.ceil(restanteCentavos / Math.max(1, dias)) / 100, dias };
}

export default function Metas() {
  const {
    cores,
    estilosTeclado,
    estilosMetas: estilos,
    estilosCompartilhados
  } = useEstilosApp();
  const { novo } = useLocalSearchParams();
  const [prazo, setPrazo] = useState('');
  const travaEnvio = useRef(false);
  const [modalVisivel, setModalVisivel] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [metaSelecionada, setMetaSelecionada] = useState(null);
  const [metaParaDetalhes, setMetaParaDetalhes] = useState(null);
  const [metaParaExcluir, setMetaParaExcluir] = useState(null);
  const [nomeMeta, setNomeMeta] = useState('');
  const [valorMeta, setValorMeta] = useState('');
  const [valorAtual, setValorAtual] = useState('');
  const lista = useRef(null);
  const [aba, setAba] = useState(ABAS[0]);
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [metas, setMetas] = useState([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const carregarMetas = useCallback(async () => {
    try {
      const resposta = await apiAutenticada('/metas');
      setMetas(resposta.metas);
      setErro('');
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }, []);
  useFocusEffect(useCallback(() => {
    carregarMetas();
  }, [carregarMetas]));
  const limparFormulario = useCallback(() => {
    setNomeMeta('');
    setPrazo('');
    setValorMeta('');
    setValorAtual('');
    setMetaSelecionada(null);
    setModoEdicao(false);
  }, []);
  function fecharModal() {
    setModalVisivel(false);
    setErro('');
    limparFormulario();
  }
  const abrirNovaMeta = useCallback(() => {
    limparFormulario();
    setErro('');
    setModalVisivel(true);
  }, [limparFormulario]);
  React.useEffect(() => {
    if (novo === '1') {
      abrirNovaMeta();
      router.setParams({ novo: undefined });
    }
  }, [novo, abrirNovaMeta]);

  function abrirEdicao(item) {
    setPrazo(item.prazo || '');
    setMetaSelecionada(item);
    setModoEdicao(true);
    setNomeMeta(item.nome);
    setValorMeta(valorParaInput(item.objetivo));
    setValorAtual(valorParaInput(item.atual));
    setErro('');
    setModalVisivel(true);
  }
  async function salvarMeta() {
    if (travaEnvio.current) return;
    if (nomeMeta.trim().length < 2) return setErro('Informe um nome com pelo menos 2 caracteres.');
    if (prazo && !dataParaIso(prazo)) return setErro('Confira a data de conclusão.');
    const objetivoNumerico = moedaParaNumero(valorMeta);
    const atualNumerico = valorAtual ? moedaParaNumero(valorAtual) : 0;
    if (!Number.isFinite(objetivoNumerico) || objetivoNumerico <= 0) {
      setErro('Informe um valor válido para a meta.');
      return;
    }
    if (!Number.isFinite(atualNumerico) || atualNumerico < 0) {
      setErro('Informe um valor atual válido.');
      return;
    }
    travaEnvio.current = true;
    setSalvando(true);
    setErro('');
    try {
      const caminho = modoEdicao ? `/metas/${metaSelecionada.id}` : '/metas';
      await apiAutenticada(caminho, {
        method: modoEdicao ? 'PUT' : 'POST',
        body: JSON.stringify({
          nome: nomeMeta,
          prazo: prazo ? dataParaIso(prazo) : null,
          objetivo: objetivoNumerico,
          atualAnterior: modoEdicao ? metaSelecionada.atual : undefined,
          atual: atualNumerico
        })
      });
      fecharModal();
      await carregarMetas();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      travaEnvio.current = false;
      setSalvando(false);
    }
  }
  async function excluirMeta() {
    if (!metaParaExcluir || travaEnvio.current) return;
    travaEnvio.current = true;
    setExcluindo(true);
    setErro('');
    try {
      await apiAutenticada(`/metas/${metaParaExcluir.id}`, {
        method: 'DELETE'
      });
      setMetaParaExcluir(null);
      await carregarMetas();
    } catch (falha) {
      setMetaParaExcluir(null);
      setErro(falha.message);
    } finally {
      travaEnvio.current = false;
      setExcluindo(false);
    }
  }
  const filtradas = metas.filter(meta => {
    if (aba === ABAS[1]) return concluida(meta);
    const emAndamento = meta.status !== 'cancelada' && !concluida(meta);
    if (!emAndamento || aba !== ABAS[2]) return emAndamento;
    const atualEmCentavos = Math.round(meta.atual * 100);
    const objetivoEmCentavos = Math.round(meta.objetivo * 100);
    return atualEmCentavos * 4 > objetivoEmCentavos * 3;
  });
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / LIMITE));
  const paginaAtual = Math.min(pagina, totalPaginas);

  function mudarPagina(destino) {
    setPagina(destino);
    lista.current?.scrollToOffset({ offset: 0, animated: false });
  }

  function renderizarItem({
    item,
    index
  }) {
    const porcentagem = progresso(item);
    const metaConcluida = concluida(item);
    const plano = acompanhamento(item);
    return <CartaoAnimado style={[estilos.cartao, metaConcluida && estilos.cartaoConcluida]} atraso={80 + index * 60}>
        <View style={estilos.cartaoCabecalho}>
          <Icon name={metaConcluida ? 'check-circle' : 'track-changes'} size={32} color={metaConcluida ? cores.sucesso : cores.primaria} />
          <View style={{flex:1,minWidth:0}}>
            <Text style={estilos.nomeMeta}>{item.nome}</Text>
            {item.prazo && <Text style={{color:cores.textoSecundario,marginTop:4}}>{formatarEntradaData(item.prazo)}{metaConcluida ? '' : item.dias < 0 ? ' · Prazo encerrado' : item.dias === 0 ? ' · Hoje' : item.dias === 1 ? ' · Amanhã' : ' · Faltam '+item.dias+' dias'}</Text>}
          </View>
          <View style={estilos.acoesCartao}>
            <TouchableOpacity style={estilos.botaoAcao} onPress={() => abrirEdicao(item)} accessibilityLabel={`Editar meta ${item.nome}`}>
              <Icon name="edit" size={21} color={cores.primaria} />
            </TouchableOpacity>
            <TouchableOpacity style={estilos.botaoAcao} onPress={() => setMetaParaExcluir(item)} accessibilityLabel={`Excluir meta ${item.nome}`}>
              <Icon name="delete-outline" size={22} color={cores.perigo} />
            </TouchableOpacity>
          </View>
        </View>

        {metaConcluida ? <View style={estilos.concluidaSelo}>
            <Icon name="check" size={17} color={cores.sucesso} />
            <Text style={estilos.concluidaTexto}>Meta concluída</Text>
          </View> : null}

        <View style={estilos.progressoFundo}>
          <View style={[estilos.progressoFill, metaConcluida && estilos.progressoFillConcluida, {
          width: `${porcentagem}%`
        }]} />
        </View>
        <View style={estilos.informacoesLinha}>
          <Text style={estilos.valor}>{formatarReais(item.atual)}</Text>
          <Text style={estilos.valor}>{formatarReais(item.objetivo)}</Text>
        </View>
        <Text style={[estilos.statusMeta, metaConcluida && estilos.statusConcluida]}>
          {metaConcluida ? 'Concluída' : item.status === 'cancelada' ? 'Cancelada' : 'Em andamento'}
        </Text>
        <Text style={[estilos.porcentagem, metaConcluida && estilos.porcentagemConcluida]}>
          {porcentagem.toFixed(0)}%
        </Text>
        {!metaConcluida && plano.tipo === 'diario' ? <Text style={{ color: cores.textoSecundario, fontSize: 13, lineHeight: 19, marginTop: 8, textAlign: 'center' }}>Guarde {formatarReais(plano.diario)} por dia para alcançar sua meta no prazo.</Text> : null}
        <TouchableOpacity accessibilityRole="button" onPress={() => setMetaParaDetalhes(item)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: cores.primaria }}>
          <Icon name="insights" size={18} color={cores.primaria} />
          <Text style={{ color: cores.primaria, fontWeight: '700' }}>Ver detalhes</Text>
        </TouchableOpacity>
      </CartaoAnimado>;
  }
  return <TelaAnimada style={estilos.recipiente} atraso={60}>
      {erro && !modalVisivel ? <Text style={estilosCompartilhados.erroTexto}>{erro}</Text> : null}
      <AbasLista style={{ marginBottom: 20 }} opcoes={ABAS} selecionada={aba} aoSelecionar={opcao => {
        setAba(opcao);
        mudarPagina(1);
      }} />
      <FlatList
        ref={lista}
        data={filtradas.slice((paginaAtual - 1) * LIMITE, paginaAtual * LIMITE)}
        contentContainerStyle={estilosCompartilhados.espacamentoInferior150}
        renderItem={renderizarItem}
        keyExtractor={item => String(item.id)}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={<Paginacao pagina={paginaAtual} total={totalPaginas} aoMudar={mudarPagina} />}
        ListEmptyComponent={!carregando && !erro ? <Text style={{ color: cores.textoSecundario, textAlign: 'center', paddingVertical: 18 }}>Nenhuma meta nesta aba.</Text> : null}
      />
      <TouchableOpacity style={estilos.botaoAdicionar} onPress={abrirNovaMeta}>
        <Icon name="add" size={25} color={cores.sobrePrimaria} />
        <Text style={estilos.botaoTexto}>Adicionar Meta</Text>
      </TouchableOpacity>

      <Modal visible={Boolean(metaParaDetalhes)} transparent animationType="fade" onRequestClose={() => setMetaParaDetalhes(null)}>
        <AreaTeclado modal style={estilosTeclado.desvioArea}>
          <RolagemFormulario contentContainerStyle={[estilos.modalFundo, estilosTeclado.modalRolagemConteudo]} keyboardShouldPersistTaps="handled">
            {metaParaDetalhes ? (() => {
              const meta = metaParaDetalhes;
              const plano = acompanhamento(meta);
              const porcentagemMeta = progresso(meta);
              return <CartaoAnimado style={[estilos.modal, { width: '100%', maxWidth: 500, alignItems: 'stretch' }]} atraso={20}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.primariaSuave }}>
                    <Icon name={concluida(meta) ? 'check-circle' : 'track-changes'} size={25} color={concluida(meta) ? cores.sucesso : cores.primaria} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text accessibilityRole="header" style={{ color: cores.textoPrincipal, fontSize: 20, fontWeight: '700' }}>{meta.nome}</Text>
                    <Text style={{ color: cores.textoSecundario, fontSize: 13, marginTop: 3 }}>{concluida(meta) ? 'Objetivo alcançado' : 'Acompanhe seu progresso'}</Text>
                  </View>
                </View>
                <View style={estilos.progressoFundo}><View style={[estilos.progressoFill, concluida(meta) && estilos.progressoFillConcluida, { width: `${porcentagemMeta}%` }]} /></View>
                <Text style={{ color: concluida(meta) ? cores.sucesso : cores.primaria, fontSize: 24, fontWeight: '800', textAlign: 'right', marginTop: 8 }}>{porcentagemMeta.toFixed(0)}%</Text>
                <View style={{ marginTop: 12, gap: 10 }}>
                  {[['Guardado', formatarReais(meta.atual)], ['Objetivo', formatarReais(meta.objetivo)], ['Falta', formatarReais(plano.restante)]].map(([rotulo, valor]) => <View key={rotulo} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                    <Text style={{ color: cores.textoSecundario, fontSize: 14 }}>{rotulo}</Text>
                    <Text style={{ color: cores.textoPrincipal, fontSize: 14, fontWeight: '700' }}>{valor}</Text>
                  </View>)}
                </View>
                <View style={{ marginTop: 18, padding: 14, borderRadius: 14, backgroundColor: cores.superficieElevada }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name={plano.tipo === 'concluida' ? 'celebration' : plano.tipo === 'diario' ? 'event-available' : 'lightbulb-outline'} size={21} color={cores.primaria} />
                    <Text style={{ color: cores.textoPrincipal, fontSize: 15, fontWeight: '700', flex: 1 }}>
                      {plano.tipo === 'concluida' ? 'Parabéns! Você alcançou seu objetivo.' : plano.tipo === 'diario' ? `Economize ${formatarReais(plano.diario)} por dia` : plano.tipo === 'prazo_vencido' ? 'Seu prazo terminou' : 'Defina um prazo para sua meta'}
                    </Text>
                  </View>
                  <Text style={{ color: cores.textoSecundario, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
                    {plano.tipo === 'concluida' ? 'Seu esforço valeu a pena. Aproveite essa conquista!' : plano.tipo === 'diario' ? `${formatarReais(plano.restante)} restantes em ${plano.dias === 0 ? 'hoje' : `${plano.dias} ${plano.dias === 1 ? 'dia' : 'dias'}`} para chegar lá.` : plano.tipo === 'prazo_vencido' ? 'Edite a meta e escolha uma nova data para receber uma sugestão diária.' : 'Com uma data de conclusão, mostramos quanto guardar por dia para chegar lá.'}
                  </Text>
                </View>
                {meta.prazo ? <Text style={{ color: cores.textoSecundario, fontSize: 13, marginTop: 14 }}>Prazo: {formatarEntradaData(meta.prazo)}{meta.dias < 0 ? ' · vencido' : meta.dias === 0 ? ' · hoje' : ` · ${meta.dias} dias restantes`}</Text> : null}
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                  <TouchableOpacity accessibilityRole="button" onPress={() => setMetaParaDetalhes(null)} style={{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: cores.borda }}>
                    <Text style={{ color: cores.textoPrincipal, fontWeight: '700' }}>Fechar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" onPress={() => { setMetaParaDetalhes(null); abrirEdicao(meta); }} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 7, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, backgroundColor: cores.primaria }}>
                    <Icon name="edit" size={18} color={cores.sobrePrimaria} />
                    <Text style={{ color: cores.sobrePrimaria, fontWeight: '700' }}>Editar meta</Text>
                  </TouchableOpacity>
                </View>
              </CartaoAnimado>;
            })() : null}
          </RolagemFormulario>
        </AreaTeclado>
      </Modal>

      <Modal visible={modalVisivel} transparent animationType="fade" onRequestClose={fecharModal}>
        <AreaTeclado modal style={estilosTeclado.desvioArea}>
          <RolagemFormulario contentContainerStyle={[estilos.modalFundo, estilosTeclado.modalRolagemConteudo]} keyboardShouldPersistTaps="handled">
            <CartaoAnimado style={[estilos.modal,{width:'100%',maxWidth:500,alignItems:'stretch',height:'auto',borderRadius:22}]} atraso={30}>
              <View style={{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',gap:12,paddingBottom:14,borderBottomWidth:1,borderBottomColor:cores.borda}}>
                <View style={{flexDirection:'row',alignItems:'center',flex:1,minWidth:0,gap:10}}>
                  <View style={{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:cores.primariaSuave}}>
                    <Icon name={modoEdicao?'edit':'flag'} size={22} color={cores.primaria}/>
                  </View>
                  <View style={{flex:1,minWidth:0}}>
                    <Text accessibilityRole="header" style={estilos.modalTitulo}>{modoEdicao ? 'Editar meta' : 'Nova meta'}</Text>
                    <Text style={{color:cores.textoSecundario,fontSize:12,marginTop:3}}>{modoEdicao?'Acompanhe e ajuste seu objetivo':'Defina um objetivo com prazo claro'}</Text>
                  </View>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fechar" onPress={fecharModal} disabled={salvando} style={{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:cores.superficieElevada}}>
                  <Icon name="close" size={21} color={cores.textoPrincipal}/>
                </TouchableOpacity>
              </View>
              <View style={{marginTop:14,gap:12}}>
              <View>
                <Text style={{ color: cores.textoSecundario, fontSize: 14, fontWeight: '700', marginBottom: 7 }}>Nome da meta</Text>
                <CampoFormulario accessibilityLabel="Nome da meta" placeholder="Ex.: Viagem para a praia" placeholderTextColor={cores.textoIndicativo} style={estilos.campo} maxLength={150} value={nomeMeta} onChangeText={setNomeMeta} />
              </View>
              <View>
                <Text style={{ color: cores.textoSecundario, fontSize: 14, fontWeight: '700', marginBottom: 7 }}>Valor desejado</Text>
                <CampoFormulario accessibilityLabel="Valor da meta" style={estilos.campo} keyboardType="decimal-pad" value={valorMeta} onChangeText={setValorMeta} mask="currency" />
              </View>
              <View>
                <Text style={{ color: cores.textoSecundario, fontSize: 14, fontWeight: '700', marginBottom: 7 }}>{modoEdicao ? 'Total guardado na meta' : 'Valor guardado fora do app'}</Text>
                <CampoFormulario accessibilityLabel="Valor já guardado" style={estilos.campo} keyboardType="decimal-pad" value={valorAtual} onChangeText={setValorAtual} mask="currency" />
                <Text style={{ color: cores.textoSecundario, fontSize:12,lineHeight:18,marginTop:6 }}>
                  {modoEdicao ? `Inclui ${formatarReais(Math.min(metaSelecionada.atual, metaSelecionada.vinculado || 0))} em receitas reservadas. Ajuste aqui só a parte externa.` : 'Esse valor inicial não reduz o saldo disponível. Para reservar uma receita da conta, vincule o lançamento à meta.'}
                </Text>
              </View>
              <View>
                <Text style={{color: cores.textoSecundario, fontWeight:'700', marginBottom:7}}>Data de conclusão (opcional)</Text>
                <CampoData placeholder="Prazo" value={prazo} onChangeText={setPrazo} style={estilos.campo} />
              </View>
              </View>
              {erro ? <Text style={estilosCompartilhados.erroTexto}>{erro}</Text> : null}
              <View style={estilos.modalBotoes}>
                <TouchableOpacity style={estilos.cancelar} onPress={fecharModal} disabled={salvando}>
                  <Text style={estilos.cancelarTexto}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={estilos.salvar} onPress={salvarMeta} disabled={salvando}>
                  <Text style={estilos.salvarTexto}>
                    {salvando ? 'Salvando...' : modoEdicao ? 'Salvar alterações' : 'Criar meta'}
                  </Text>
                </TouchableOpacity>
              </View>
            </CartaoAnimado>
          </RolagemFormulario>
        </AreaTeclado>
      </Modal>

      <Modal visible={Boolean(metaParaExcluir)} transparent animationType="fade" onRequestClose={() => !excluindo && setMetaParaExcluir(null)}>
        <View style={estilos.modalFundoExcluir}>
          <CartaoAnimado style={estilos.modalExcluir} atraso={30}>
            <View style={estilos.iconeExcluir}>
              <Icon name="delete-outline" size={30} color={cores.perigo} />
            </View>
            <Text accessibilityRole="header" style={estilos.modalTitulo}>Excluir esta meta?</Text>
            <Text style={estilos.textoConfirmacao}>
              A meta “{metaParaExcluir?.nome}” e seu histórico serão removidos.
            </Text>
            <View style={estilos.modalBotoes}>
              <TouchableOpacity style={estilos.salvar} onPress={() => setMetaParaExcluir(null)} disabled={excluindo}>
                <Text style={estilos.salvarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={estilos.cancelar} onPress={excluirMeta} disabled={excluindo}>
                <Text style={[estilos.cancelarTexto, { color: cores.perigo }]}>{excluindo ? 'Excluindo...' : 'Excluir'}</Text>
              </TouchableOpacity>
            </View>
          </CartaoAnimado>
        </View>
      </Modal>

      <BarraNavegacao />
    </TelaAnimada>;
}

// Gerencia metas financeiras do usuário.
// Permite criar, ajustar valor atual e acompanhar progresso até o objetivo.
// valorParaInput transforma número em texto brasileiro com duas casas.
// moedaParaNumero aceita vírgula, ponto decimal ou separador de milhar brasileiro.
// progresso limita o percentual em 100; concluida identifica meta concluída pelo status ou progresso.
// modalVisivel separa criação/edição; metaParaExcluir controla confirmação de exclusão.
