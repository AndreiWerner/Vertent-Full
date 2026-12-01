// app/agro/solo.tsx
//
// 🌱 MÓDULO AGRO. Consome exclusivamente GET /agro/terrenos/:id/solo.
// Diferencia claramente "dados disponíveis" (sempre rotulados como
// ESTIMATIVA REGIONAL, nunca como análise da própria propriedade) de
// "dados indisponíveis" -- nunca preenche campo ausente com valor
// fictício (pedido, seção 8).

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
import { agroStyles } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarSolo } from "../../src/services/agro/soloService";

type Caracteristicas = {
  textura?: string | null;
  ph?: number | null;
  materia_organica?: number | null;
  ctc?: number | null;
  calcio?: number | null;
  magnesio?: number | null;
  potassio?: number | null;
  fosforo?: number | null;
  aluminio?: number | null;
};

type EstadoTela =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; motivo: string }
  | {
      tipo: "ok";
      municipio?: string;
      uf?: string;
      fonte?: string;
      nivelConfianca?: string;
      descricao?: string;
      caracteristicas: Caracteristicas;
      limitacoes: string[];
      distanciaKm: number | null;
      recomendacaoMensagem?: string;
    };

const MOTIVOS: Record<string, string> = {
  COORDENADAS_INDISPONIVEIS:
    "Esta propriedade não possui coordenadas geográficas suficientes para esta análise.",
  MUNICIPIO_NAO_IDENTIFICADO:
    "Não foi possível identificar o município desta propriedade.",
  GEOCODIFICACAO_INDISPONIVEL:
    "Não foi possível obter a localização no momento (serviço externo indisponível). Tente novamente em alguns minutos.",
  SERVICO_SOLO_INDISPONIVEL: "O serviço de dados de solo está indisponível no momento.",
  DADOS_INSUFICIENTES:
    "Não foram encontrados dados regionais suficientes para esta localização.",
};

const ROTULOS_CARACTERISTICAS: [keyof Caracteristicas, string, string][] = [
  ["textura", "Textura", ""],
  ["ph", "pH", ""],
  ["materia_organica", "Matéria orgânica", " %"],
  ["ctc", "CTC", " cmolc/dm³"],
  ["calcio", "Cálcio", " cmolc/dm³"],
  ["magnesio", "Magnésio", " cmolc/dm³"],
  ["potassio", "Potássio", " mg/dm³"],
  ["fosforo", "Fósforo", " mg/dm³"],
  ["aluminio", "Alumínio", " cmolc/dm³"],
];

function formatarValor(valor: unknown, sufixo: string): string {
  if (valor == null || valor === "") return "-";
  if (typeof valor === "number") {
    return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}${sufixo}`;
  }
  return String(valor);
}

export default function Solo() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId = typeof params.terrenoId === "string" ? params.terrenoId : "";
  const matriculaParam = typeof params.matricula === "string" ? params.matricula : "";

  const [estado, setEstado] = useState<EstadoTela>({ tipo: "carregando" });

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    setEstado({ tipo: "carregando" });

    if (!terrenoId) {
      setEstado({ tipo: "erro", mensagem: "Propriedade não identificada para esta análise." });
      return;
    }

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const resposta = await buscarSolo(sessao.token, terrenoId);

    if (!resposta.ok) {
      if (sessaoExpirada(resposta.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setEstado({ tipo: "erro", mensagem: resposta.error ?? "Não foi possível carregar os dados." });
      return;
    }

    // Resposta achatada de erro -- sem `solo` aninhado.
    if (resposta.disponivel === false) {
      setEstado({
        tipo: "indisponivel",
        motivo: resposta.mensagem || MOTIVOS[resposta.motivo] || "Dados de solo não disponíveis para esta propriedade no momento.",
      });
      return;
    }

    if (!resposta.solo?.disponivel) {
      setEstado({
        tipo: "indisponivel",
        motivo: "Dados de solo não disponíveis para esta propriedade no momento.",
      });
      return;
    }

    setEstado({
      tipo: "ok",
      municipio: resposta.localizacao?.municipio,
      uf: resposta.localizacao?.uf,
      fonte: resposta.solo.fonte,
      nivelConfianca: resposta.solo.nivel_confianca,
      descricao: resposta.solo.descricao,
      caracteristicas: resposta.caracteristicas ?? {},
      limitacoes: resposta.nutrientes?.possiveis_limitacoes ?? [],
      distanciaKm: resposta.distancia_amostra_km ?? null,
      recomendacaoMensagem: resposta.recomendacao?.mensagem,
    });
  }, [terrenoId, encerrarSessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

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
        <Text style={agroStyles.headerTitle}>Solo e Fertilidade</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando informações de solo...</Text>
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

      {estado.tipo === "indisponivel" && (
        <View style={agroStyles.centro}>
          <Ionicons name="flower-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Dados ainda não disponíveis</Text>
          <Text style={agroStyles.centroTexto}>{estado.motivo}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          {!!matriculaParam && (
            <Text style={agroStyles.secaoTitulo}>Terreno {matriculaParam}</Text>
          )}
          {!!(estado.municipio && estado.uf) && (
            <Text style={[agroStyles.secaoAviso, { marginBottom: 16 }]}>
              {estado.municipio} • {estado.uf}
            </Text>
          )}

          <View style={styles.avisoRegional}>
            <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
            <Text style={styles.avisoRegionalTexto}>
              {estado.descricao ||
                "Estimativa regional baseada em amostras próximas, não uma análise laboratorial desta propriedade."}
            </Text>
          </View>

          <View style={agroStyles.card}>
            <Text style={agroStyles.cardTitulo}>Características (amostra regional)</Text>
            {ROTULOS_CARACTERISTICAS.map(([chave, rotulo, sufixo]) => (
              <View key={chave} style={styles.linhaCaracteristica}>
                <Text style={styles.linhaCaracteristicaLabel}>{rotulo}</Text>
                <Text style={styles.linhaCaracteristicaValor}>
                  {formatarValor(estado.caracteristicas[chave], sufixo)}
                </Text>
              </View>
            ))}
          </View>

          {estado.limitacoes.length > 0 && (
            <View style={agroStyles.card}>
              <Text style={agroStyles.cardTitulo}>Possíveis limitações regionais</Text>
              {estado.limitacoes.map((item, i) => (
                <View key={i} style={agroStyles.itemLista}>
                  <Text style={agroStyles.itemListaMarcador}>•</Text>
                  <Text style={agroStyles.itemListaTexto}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {!!estado.recomendacaoMensagem && (
            <Text style={[agroStyles.secaoAviso, { marginTop: 4 }]}>
              {estado.recomendacaoMensagem}
            </Text>
          )}

          <Text style={agroStyles.fonteTexto}>
            {estado.fonte ? `Fonte: ${estado.fonte}` : ""}
            {estado.distanciaKm != null
              ? ` • Amostra a ${estado.distanciaKm.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`
              : ""}
            {estado.nivelConfianca ? ` • Confiança: ${estado.nivelConfianca.toLowerCase()}` : ""}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = {
  avisoRegional: {
    flexDirection: "row" as const,
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  avisoRegionalTexto: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    lineHeight: 18,
  },
  linhaCaracteristica: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.bg,
  },
  linhaCaracteristicaLabel: {
    fontSize: 13,
    color: colors.medium,
  },
  linhaCaracteristicaValor: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.ink,
  },
};
