import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTema } from '../../contextos/ContextoTema';
import { AreaTeclado } from '../../componentes/LayoutFormulario';
import { TelaAnimada } from '../../componentes/TelaAnimada';
import { apiAutenticada } from '../../servicos/financeiro';

const tipos = ['Despesa', 'Receita'];
export default function Categorias() {
  const { cores } = useTema();
  const { novo } = useLocalSearchParams();
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState('');
  const [form, setForm] = useState(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const carregar = useCallback(async () => {
    try {
      const grupos = await Promise.all(tipos.map(async tipo => {
        const dados = await apiAutenticada('/financeiro/opcoes?tipo=' + tipo);
        return dados.categorias.map(item => ({...item,tipo}));
      }));
      setLista(grupos.flat());
    } catch (falha) { setErro(falha.message); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  function abrir(item = {nome:'', tipo:'Despesa'}) {
    setErro('');
    setForm(item);
  }
  useEffect(() => {
    if (novo === '1') {
      abrir();
      router.setParams({novo:undefined});
    }
  }, [novo]);
  function fechar() {
    if (!salvando) { setErro(''); setForm(null); }
  }
  async function salvar() {
    if (salvando) return;
    setSalvando(true);
    setErro('');
    try {
      const resposta = await apiAutenticada('/financeiro/categorias' + (form.id ? '/'+form.id : ''), {
        method: form.excluir ? 'DELETE' : form.id ? 'PUT' : 'POST',
        body: JSON.stringify({nome:form.nome, tipo:form.tipo})
      });
      if (!form.id && lista?.some(item => item.id === resposta.categoria.id)) {
        setErro('Essa categoria já está na lista.');
        return;
      }
      setForm(null);
      setBusca('');
      await carregar();
    } catch (falha) { setErro(falha.message); }
    finally { setSalvando(false); }
  }
  const titulo = {color:cores.textoPrincipal,fontSize:19,fontWeight:'800'};
  const nota = {color:cores.textoSecundario,lineHeight:21,fontSize:13};
  const linha = {flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8};
  const campo = {color:cores.textoPrincipal,borderWidth:1,borderColor:cores.borda,borderRadius:12,padding:13,fontSize:16,backgroundColor:cores.campo};
  function botao(label,acao,destaque=false,perigo=false,contexto='') {
    return <Pressable key={label} accessibilityRole="button" accessibilityLabel={(label+' '+contexto).trim()} disabled={salvando} onPress={acao}
      style={{paddingHorizontal:14,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:12,backgroundColor:destaque?cores.primaria:'transparent',borderWidth:destaque?0:1,borderColor:perigo?cores.perigo+'55':cores.borda}}>
      <Text style={{fontWeight:'700',color:perigo?cores.perigo:destaque?cores.sobrePrimaria:cores.textoLink}}>{label}</Text>
    </Pressable>;
  }
  const aviso = erro ? <Text accessibilityRole="alert" style={{color:cores.perigo}}>{erro}</Text> : null;
  return <TelaAnimada larguraMaxima={760} style={{flex:1,backgroundColor:cores.fundo}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:18,gap:14,paddingBottom:100}}>
      <View style={{gap:4,paddingBottom:4}}>
        <Text accessibilityRole="header" style={{color:cores.textoPrincipal,fontSize:26,fontWeight:'800'}}>Categorias</Text>
        <Text style={nota}>Organize receitas e despesas em uma lista fácil de consultar.</Text>
      </View>
      <View style={[linha,{justifyContent:'space-between',padding:12,borderRadius:16,borderWidth:1,borderColor:cores.borda,backgroundColor:cores.superficie}]}> 
        <View style={{flexGrow:1,flexBasis:240}}>
          <TextInput accessibilityLabel="Buscar categoria" placeholder="Buscar categoria" placeholderTextColor={cores.textoSecundario} style={{...campo,borderWidth:0,paddingVertical:10}} value={busca} onChangeText={setBusca}/>
        </View>
        {botao('Nova categoria',()=>abrir(),true)}
      </View>
      {!form && aviso}
      {!form && erro ? botao('Recarregar',()=>{setErro('');carregar();}) : null}
      {!lista && !erro && <Text style={nota}>Carregando categorias…</Text>}
      {lista && tipos.map(tipo=>{
        const itens=lista.filter(item=>item.tipo===tipo && item.nome.toLowerCase().includes(busca.trim().toLowerCase()));
        return <View key={tipo} style={{gap:8}}>
          <View style={[linha,{justifyContent:'space-between',marginTop:8}]}>
            <Text accessibilityRole="header" style={titulo}>{tipo === 'Despesa' ? 'Despesas' : 'Receitas'}</Text>
            <View style={{minWidth:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:cores.primariaSuave}}>
              <Text style={{color:cores.primaria,fontWeight:'800',fontSize:13}}>{itens.length}</Text>
            </View>
          </View>
          {!itens.length && <View style={{padding:16,borderRadius:14,borderWidth:1,borderColor:cores.borda,backgroundColor:cores.superficieSecundaria}}>
            <Text style={nota}>Nenhuma categoria encontrada.</Text>
          </View>}
          {itens.map(item=><View key={item.id} style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,minHeight:68,borderRadius:15,borderWidth:1,borderColor:cores.borda,backgroundColor:cores.superficie,padding:12}}>
            <View style={{width:42,height:42,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:item.tipo==='Receita'?cores.sucessoSuave:cores.primariaSuave}}>
              <Text style={{color:item.tipo==='Receita'?cores.sucesso:cores.primaria,fontSize:18,fontWeight:'900'}}>{item.nome.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{flexGrow:1,flexBasis:150,minWidth:0}}>
              <Text numberOfLines={1} style={{color:cores.textoPrincipal,fontSize:16,fontWeight:'700'}}>{item.nome}</Text>
              <Text style={{color:cores.textoSecundario,fontSize:12,marginTop:3}}>{item.padrao?'Categoria padrão':'Categoria pessoal'}</Text>
            </View>
            {item.padrao ? <View style={{paddingHorizontal:10,paddingVertical:7,borderRadius:999,backgroundColor:cores.superficieElevada}}>
              <Text style={{color:cores.textoSecundario,fontSize:12,fontWeight:'700'}}>Protegida</Text>
            </View> : <View style={linha}>
              {botao('Editar',()=>abrir(item),false,false,item.nome)}
              {botao('Excluir',()=>abrir({...item,excluir:true}),false,true,item.nome)}
            </View>}
          </View>)}
        </View>;
      })}
    </ScrollView>
    <Modal visible={!!form} transparent animationType="fade" onRequestClose={fechar}>
      <AreaTeclado modal style={{flex:1,justifyContent:'center',padding:12,backgroundColor:'rgba(0,0,0,.58)'}}>
        {form && <ScrollView keyboardShouldPersistTaps="handled" style={{flexGrow:0,width:'100%',maxWidth:480,maxHeight:'92%',alignSelf:'center',borderRadius:22,borderWidth:1,borderColor:cores.borda,backgroundColor:cores.fundo}} contentContainerStyle={{padding:20,gap:16}}>
          <View style={[linha,{justifyContent:'space-between'}]}>
            <View style={{flex:1,minWidth:0}}>
              <Text accessibilityRole="header" style={{color:cores.textoPrincipal,fontSize:21,fontWeight:'800'}}>{form.excluir?'Excluir categoria':form.id?'Editar categoria':'Nova categoria'}</Text>
              <Text style={{color:cores.textoSecundario,fontSize:13,marginTop:3}}>{form.excluir?'Confirme antes de remover':'Use um nome curto e fácil de identificar'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={fechar} disabled={salvando} style={{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:cores.superficieElevada}}>
              <Text style={{color:cores.textoPrincipal,fontSize:22,lineHeight:24}}>×</Text>
            </Pressable>
          </View>
          {form.excluir ? <View style={{padding:16,borderRadius:14,backgroundColor:cores.perigoSuave,borderWidth:1,borderColor:cores.perigo+'33'}}>
            <Text style={{color:cores.textoPrincipal,fontWeight:'700',marginBottom:5}}>{form.nome}</Text>
            <Text style={nota}>Os lançamentos existentes serão preservados e continuarão com esta categoria no histórico.</Text>
          </View> : <>
            {!form.id ? <View>
              <Text style={{color:cores.textoSecundario,fontWeight:'700',marginBottom:8}}>Tipo da categoria</Text>
              <View style={linha}>{tipos.map(tipo=>botao(tipo,()=>setForm({...form,tipo}),form.tipo===tipo,false,tipo))}</View>
            </View> : <Text style={nota}>Alterar o nome atualiza também os lançamentos anteriores.</Text>}
            <View>
              <Text style={{color:cores.textoSecundario,fontWeight:'700',marginBottom:8}}>Nome da categoria</Text>
              <TextInput style={campo} accessibilityLabel="Nome da categoria" placeholder="Ex.: Transporte" placeholderTextColor={cores.textoIndicativo} value={form.nome} maxLength={100} onChangeText={nome=>setForm({...form,nome})}/>
            </View>
          </>}
          {aviso}
          <View style={[linha,{justifyContent:'flex-end',paddingTop:4}]}>
            {botao('Cancelar',fechar)}
            {botao(salvando?'Salvando…':form.excluir?'Excluir':'Salvar',salvar,!form.excluir,form.excluir)}
          </View>
        </ScrollView>}
      </AreaTeclado>
    </Modal>
  </TelaAnimada>;
}
