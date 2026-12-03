import Constants from 'expo-constants';
import React from 'react';
import BarraNavegacao from "../../componentes/BarraNavegacao";
import { CartaoAnimado, TelaAnimada } from "../../componentes/TelaAnimada";
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { router } from 'expo-router';
import Icon from '@expo/vector-icons/MaterialIcons';
import { useEstilosApp } from "../../style/style";
// Tela institucional com informações sobre o Nexus Finance.
// Apresenta versão, finalidade e avisos legais relevantes ao usuário.
// Esta tela usa apenas dados estáticos e navegação para ajuda; não altera dados da conta.
// Destaques explicam organização, metas, painel e fluxo; cartões finais descrevem registros e conta.
export default function SobreApp() {
  const {
    cores,
    estilosCompartilhados,
    estilosSobreApp: estilos
  } = useEstilosApp();
  return <TelaAnimada larguraMaxima={640} style={estilos.recipiente} atraso={60}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={estilosCompartilhados.espacamentoInferior120}>
        <CartaoAnimado style={estilos.mainCartao} atraso={40}>
          <View style={{alignItems:'center',paddingVertical:6}}>
            <View style={{width:58,height:58,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:cores.primariaSuave,marginBottom:10}}>
              <Icon name="account-balance-wallet" size={30} color={cores.primaria}/>
            </View>
            <Text style={estilos.appNome}>Nexus Finance</Text>
            <Text style={{color:cores.textoSecundario,marginTop:6,textAlign:'center'}}>Organize seu dinheiro com clareza</Text>
            <Text style={{color:cores.textoSecundario,marginTop:4,fontSize:12}}>Versão {Constants.expoConfig?.version || '1.0.0'}</Text>
          </View>
        </CartaoAnimado>

        <CartaoAnimado style={estilos.featuresCartao} atraso={120}>
          <Text style={estilos.featuresTitulo}>Recursos do aplicativo</Text>

          <View style={estilos.destaqueLinha}>
            <View style={[estilos.destaqueIcone, estilosCompartilhados.destaqueRoxo]}>
              <Icon name="wallet-travel" size={22} color={cores.sobrePrimaria} />
            </View>
            <View style={estilos.destaqueTexts}>
              <Text accessibilityRole="link" onPress={()=>router.push('/categoria')} style={[estilos.destaqueTitulo,{color:cores.textoLink}]}>Categorias ›</Text>
              <Text style={estilos.destaqueTexto}>
                Centralize todas as suas contas, receitas e despesas em um só lugar
              </Text>
            </View>
          </View>

          <View style={estilos.destaqueLinha}>
            <View style={[estilos.destaqueIcone, estilosCompartilhados.destaqueAzul]}>
              <Icon name="flag" size={22} color={cores.sobrePrimaria} />
            </View>
            <View style={estilos.destaqueTexts}>
              <Text accessibilityRole="link" onPress={()=>router.push('/metas')} style={[estilos.destaqueTitulo,{color:cores.textoLink}]}>Metas Financeiras ›</Text>
              <Text style={estilos.destaqueTexto}>Escolha um prazo, reserve receitas e acompanhe o que falta guardar.</Text>
            </View>
          </View>

          <View style={estilos.destaqueLinha}>
            <View style={[estilos.destaqueIcone, estilosCompartilhados.destaqueVioleta]}>
              <Icon name="insert-chart" size={22} color={cores.sobrePrimaria} />
            </View>
            <View style={estilos.destaqueTexts}>
              <Text accessibilityRole="link" onPress={()=>router.push('/painel')} style={[estilos.destaqueTitulo,{color:cores.textoLink}]}>Painel financeiro ›</Text>
              <Text style={estilos.destaqueTexto}>Visualize seu progresso com gráficos claros.</Text>
            </View>
          </View>

          <View style={estilos.destaqueLinha}>
            <View style={[estilos.destaqueIcone, estilosCompartilhados.destaqueVermelho]}>
              <Icon name="sync-alt" size={22} color={cores.sobrePrimaria} />
            </View>
            <View style={estilos.destaqueTexts}>
              <Text accessibilityRole="link" onPress={()=>router.push('/fluxoFinanceiro')} style={[estilos.destaqueTitulo,{color:cores.textoLink}]}>Controle de Fluxo ›</Text>
              <Text style={estilos.destaqueTexto}>
                Entenda seu fluxo de caixa para um futuro financeiro saudável.
              </Text>
            </View>
          </View>
        </CartaoAnimado>

        <View style={estilos.informacoesCartao}>
          <View>
            <Text style={estilos.informacoesTitulo}>Seus registros</Text>
            <Text style={estilos.informacoesTexto}>
              Consulte suas receitas e despesas no Fluxo financeiro. Use o Painel financeiro para
              analisar resultados, previsões e metas em um só lugar.
            </Text>
          </View>
        </View>

        <View style={estilos.informacoesCartao}>
          <View>
            <Text style={estilos.informacoesTitulo}>Sua conta</Text>
            <Text style={estilos.informacoesTexto}>
              Suas categorias personalizadas e seus anexos ficam vinculados à sua conta. Para sair
              do aplicativo, use Encerrar sessão no Perfil.
            </Text>
          </View>
        </View>

        <TouchableOpacity style={estilos.contatoCartao} activeOpacity={0.9} onPress={() => router.push('/menus/centralAjuda')}>
          <View style={estilos.contatoEsquerda}>
            <Icon name="person" size={20} color={cores.textoPrincipal} />
            <Text style={estilos.contatoTexto}>Central de ajuda</Text>
          </View>
          <Icon name="chevron-right" size={24} color={cores.textoPrincipal} />
        </TouchableOpacity>

        <View style={estilos.rodape}>
          <Text style={estilos.rodapeApp}>© Nexus Finance</Text>
          <Text style={estilos.rodapeCopy}>Copyright © 2026</Text>
        </View>
      </ScrollView>

      <BarraNavegacao />
    </TelaAnimada>;
}
