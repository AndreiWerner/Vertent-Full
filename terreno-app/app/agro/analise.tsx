// app/agro/analise.tsx
//
// 🤖 MÓDULO AGRO. Consome GET /agro/terrenos/:id/analise (motor
// determinístico, ETAPA 7) e, sob demanda, GET
// /agro/terrenos/:id/analise/ia (ETAPA 8). Preserva POTENCIAL /
// ATENCAO / DADOS_INSUFICIENTES tal como o Backend calculou -- nunca
// vira ranking/nota (pedido, seção 11). A interpretação por IA é
// carregada só quando o usuário pede ("Ver interpretação"), e é
// sempre apresentada como uma explicação complementar, nunca como
// autoridade absoluta (pedido, seção 12/19).

import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../src/theme/colors";
import { agroStyles, corDoStatus, rotuloStatus } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarAnalise, buscarAnaliseIa } from "../../src/services/agro/analiseService";

type Resumo = {
  status_geral: string;
  pontos_favoraveis: string[];
  pontos_atencao: string[];
  dados_faltantes: string[];
};

type ModuloResumo = { disponivel: boolean };

type EstadoAnalise =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | {
      tipo: "ok";
      matricula?: string;
      resumo: Resumo;
      modulos: Record<string, ModuloResumo>;
      fontes: { nome: string }[];
      observacao: string;
    };

type EstadoIa =
  | { tipo: "nao_carregado" }
  | { tipo: "carregando" }
  | { tipo: "indisponivel"; motivo: string }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "ok"; resumo: string; explicacao: Record<string, string> };

const ROTULOS_MODULO: Record<string, { titulo: string; rota: string }> = {
  clima: { titulo: "Clima", rota: "/agro/clima" },
  cafeicultura: { titulo: "Cafeicultura", rota: "/agro/cafeicultura" },
  culturas: { titulo: "Culturas", rota: "/agro/culturas" },
  solo: { titulo: "Solo", rota: "/agro/solo" },
  pecuaria: { titulo: "Pecuária", rota: "/agro/pecuaria" },
  mercado: { titulo: "Mercado", rota: "/agro/mercado" },
};

export default function Analise() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId = typeof params.terrenoId === "string" ? params.terrenoId : "";
  const matriculaParam = typeof params.matricula === "string" ? params.matricula : "";

  const [estado, setEstado] = useState<EstadoAnalise>({ tipo: "carregando" });
  const [estadoIa, setEstadoIa] = useState<EstadoIa>({ tipo: "nao_carregado" });

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    setEstado({ tipo: "carregando" });
    setEstadoIa({ tipo: "nao_carregado" });

    if (!terrenoId) {
      setEstado({ tipo: "erro", mensagem: "Propriedade não identificada para esta análise." });
      return;
    }

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarAnalise(sessao.token, terrenoId);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstado({ tipo: "erro", mensagem: resposta.error ?? "Não foi possível carregar a análise." });
      return;
    }

    const modulos: Record<string, ModuloResumo> = {};
    for (const chave of Object.keys(ROTULOS_MODULO)) {
      modulos[chave] = { disponivel: !!resposta.analise?.[chave]?.disponivel };
    }

    setEstado({
      tipo: "ok",
      matricula: resposta.terreno?.matricula,
      resumo: resposta.resumo,
      modulos,
      fontes: resposta.fontes ?? [],
      observacao: resposta.observacao,
    });
  }, [terrenoId, encerrarSessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const carregarIa = useCallback(async () => {
    setEstadoIa({ tipo: "carregando" });

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarAnaliseIa(sessao.token, terrenoId);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstadoIa({ tipo: "erro", mensagem: resposta.error ?? "Não foi possível carregar a interpretação." });
      return;
    }

    if (!resposta.disponivel) {
      setEstadoIa({
        tipo: "indisponivel",
        motivo:
          resposta.motivo === "IA_RESPOSTA_INVALIDA"
            ? "A interpretação não pôde ser gerada no momento. Tente novamente."
            : "A interpretação por IA está indisponível no momento.",
      });
      return;
    }

    setEstadoIa({ tipo: "ok", resumo: resposta.resumo, explicacao: resposta.explicacao ?? {} });
  }, [terrenoId, encerrarSessao]);

  const matricula = estado.tipo === "ok" ? estado.matricula || matriculaParam : matriculaParam;

  return (
    <View style={agroStyles.container}>
      <View style={agroStyles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={agroStyles.voltar}
        >
          <Ionicons name="chevron-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={agroStyles.headerTitle}>Análise da Propriedade</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando análise...</Text>
        </View>
      )}

      {estado.tipo === "erro" && (
        <View style={agroStyles.centro}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTexto}>Não foi possível carregar os dados.</Text>
          <TouchableOpacity onPress={carregar} style={agroStyles.retryButton}>
            <Text style={agroStyles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {!!matricula && (
            <Text style={[agroStyles.secaoTitulo, { marginBottom: 12 }]}>
              Terreno {matricula}
            </Text>
          )}

          <View style={agroStyles.card}>
            <View
              style={[
                agroStyles.badge,
                { backgroundColor: corDoStatus(estado.resumo.status_geral) },
              ]}
            >
              <Text style={agroStyles.badgeTexto}>{rotuloStatus(estado.resumo.status_geral)}</Text>
            </View>
            <Text style={agroStyles.cardTitulo}>Status geral da propriedade</Text>
          </View>

          {estado.resumo.pontos_favoraveis.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Pontos favoráveis</Text>
              {estado.resumo.pontos_favoraveis.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {estado.resumo.pontos_atencao.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Pontos de atenção</Text>
              {estado.resumo.pontos_atencao.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {estado.resumo.dados_faltantes.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Dados ainda não considerados</Text>
              {estado.resumo.dados_faltantes.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[agroStyles.secaoTitulo, { marginTop: 8 }]}>Módulos consultados</Text>
          {Object.entries(ROTULOS_MODULO).map(([chave, rotulo]) => {
            const disponivel = estado.modulos[chave]?.disponivel;
            return (
              <TouchableOpacity
                key={chave}
                activeOpacity={0.85}
                onPress={() =>
                  router.push({ pathname: rotulo.rota as any, params: { terrenoId, matricula } })
                }
                style={[agroStyles.card, { flexDirection: "row", alignItems: "center", gap: 10 }]}
              >
                <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: colors.ink }}>
                  {rotulo.titulo}
                </Text>
                <Text style={{ fontSize: 12, color: disponivel ? colors.primary : colors.medium }}>
                  {disponivel ? "Disponível" : "Indisponível"}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.medium} />
              </TouchableOpacity>
            );
          })}

          <Text style={[agroStyles.secaoTitulo, { marginTop: 12 }]}>Interpretação da análise</Text>
          <Text style={agroStyles.secaoAviso}>
            Texto gerado por IA a partir da análise acima -- não substitui avaliação técnica de um
            profissional.
          </Text>

          {estadoIa.tipo === "nao_carregado" && (
            <TouchableOpacity onPress={carregarIa} style={agroStyles.botaoSecundario}>
              <Text style={agroStyles.botaoSecundarioTexto}>Ver interpretação</Text>
            </TouchableOpacity>
          )}

          {estadoIa.tipo === "carregando" && (
            <View style={[agroStyles.centro, { flex: 0, paddingVertical: 24 }]}>
              <ActivityIndicator color={colors.white} />
              <Text style={agroStyles.centroTexto}>Gerando interpretação...</Text>
            </View>
          )}

          {(estadoIa.tipo === "indisponivel" || estadoIa.tipo === "erro") && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.paragrafo}>
                {estadoIa.tipo === "indisponivel" ? estadoIa.motivo : estadoIa.mensagem}
              </Text>
              <TouchableOpacity onPress={carregarIa} style={{ marginTop: 8 }}>
                <Text style={{ color: colors.primary, fontWeight: "600" }}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          )}

          {estadoIa.tipo === "ok" && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.paragrafo}>{estadoIa.resumo}</Text>
              {!!estadoIa.explicacao.visao_geral && (
                <Text style={[agroStyles.paragrafo, { marginTop: 8 }]}>
                  {estadoIa.explicacao.visao_geral}
                </Text>
              )}
              {Object.entries(estadoIa.explicacao)
                .filter(([chave]) => chave !== "visao_geral")
                .map(([chave, texto]) => (
                  <View key={chave} style={{ marginTop: 12 }}>
                    <Text style={agroStyles.linhaLabel}>
                      {ROTULOS_MODULO[chave]?.titulo || chave}
                    </Text>
                    <Text style={[agroStyles.paragrafo, { marginTop: 2 }]}>{texto}</Text>
                  </View>
                ))}
            </View>
          )}

          <Text style={agroStyles.secaoAviso}>{estado.observacao}</Text>

          {estado.fontes.length > 0 && (
            <Text style={agroStyles.fonteTexto}>
              Fontes: {estado.fontes.map((f) => f.nome).join(" • ")}
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}
