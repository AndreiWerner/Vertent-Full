// app/agro/clima.tsx
//
// 🌧️ MÓDULO AGRO -- ETAPA 1. Consome exclusivamente o Vertent Backend
// (GET /agro/terrenos/:id/resumo e GET /agro/terrenos/:id/clima) --
// nunca fala com Open-Meteo/NASA/INMET diretamente (pedido, seção 8).
//
// Recarrega do zero sempre que `terrenoId` mudar (TESTE 17 do pedido:
// trocar de propriedade não pode deixar dado do terreno anterior na
// tela) -- por isso o efeito abaixo tem `[terrenoId]` como dependência
// e limpa o estado antigo antes de buscar o novo.

import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadow, radius } from "../../src/theme/colors";
import { agroStyles } from "../../src/theme/agroScreenStyles";
import { carregarSessao, limparSessao, sessaoExpirada } from "../../src/services/auth";
import { buscarResumo } from "../../src/services/agro/agroService";
import { buscarClima } from "../../src/services/agro/climaService";

type DiaPrevisao = {
  data: string;
  temperatura_min_c: number | null;
  temperatura_max_c: number | null;
  precipitacao_mm: number | null;
};

type ResumoTerreno = {
  matricula?: string;
  altura_min?: number | null;
  altura_max?: number | null;
  latitude?: number;
  longitude?: number;
};

type EstadoClima =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "indisponivel"; motivo: string }
  | {
      tipo: "ok";
      fonte: string;
      atualizadoEm: string | null;
      latitude: number;
      longitude: number;
      previsao: DiaPrevisao[];
      precipitacaoTotalMm: number | null;
      diasTotal: number;
    };

// "Hoje" / "Amanhã" pelos dois primeiros dias da previsão; os demais,
// como "20/09" (a partir da data que o próprio Backend devolveu --
// nunca calculado a partir do relógio do aparelho, pra não divergir do
// fuso usado pelo Open-Meteo).
function rotuloDia(dataIso: string, indice: number): string {
  if (indice === 0) return "Hoje";
  if (indice === 1) return "Amanhã";
  const partes = dataIso.split("-"); // "2026-09-20"
  if (partes.length !== 3) return dataIso;
  return `${partes[2]}/${partes[1]}`;
}

function formatarTemperatura(valor: number | null | undefined): string {
  if (typeof valor !== "number") return "-";
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}°`;
}

function formatarPrecipitacao(valor: number | null | undefined): string {
  if (typeof valor !== "number") return "-";
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mm`;
}

function formatarAtualizadoEm(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function Clima() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId =
    typeof params.terrenoId === "string" ? params.terrenoId : "";
  const matriculaParam =
    typeof params.matricula === "string" ? params.matricula : "";

  const [resumo, setResumo] = useState<ResumoTerreno | null>(null);
  const [estado, setEstado] = useState<EstadoClima>({ tipo: "carregando" });

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    // Limpa qualquer dado da propriedade anterior ANTES de buscar o
    // novo terreno -- nunca mostrar dado antigo enquanto carrega.
    setResumo(null);
    setEstado({ tipo: "carregando" });

    if (!terrenoId) {
      setEstado({
        tipo: "erro",
        mensagem: "Propriedade não identificada para consulta climática.",
      });
      return;
    }

    const sessao = await carregarSessao();
    if (!sessao?.token) {
      await encerrarSessao();
      return;
    }

    const [respostaResumo, respostaClima] = await Promise.all([
      buscarResumo(sessao.token, terrenoId),
      buscarClima(sessao.token, terrenoId),
    ]);

    if (!respostaResumo.ok && sessaoExpirada(respostaResumo.status)) {
      Alert.alert("", "Sua sessão expirou. Faça login novamente.");
      await encerrarSessao();
      return;
    }
    if (!respostaClima.ok && sessaoExpirada(respostaClima.status)) {
      Alert.alert("", "Sua sessão expirou. Faça login novamente.");
      await encerrarSessao();
      return;
    }

    // O resumo é só complemento visual (matrícula/altitude) -- se ele
    // falhar mas o clima vier certo, a tela de clima continua útil.
    if (respostaResumo.ok) {
      setResumo(respostaResumo.terreno ?? null);
    }

    if (!respostaClima.ok) {
      setEstado({
        tipo: "erro",
        mensagem: respostaClima.error ?? "Não foi possível carregar os dados climáticos.",
      });
      return;
    }

    if (!respostaClima.disponivel) {
      setEstado({
        tipo: "indisponivel",
        motivo:
          respostaClima.motivo ??
          "Esta propriedade não possui coordenadas geográficas suficientes para realizar a análise.",
      });
      return;
    }

    setEstado({
      tipo: "ok",
      fonte: respostaClima.fonte ?? "Open-Meteo",
      atualizadoEm: respostaClima.atualizado_em ?? null,
      latitude: respostaClima.localizacao?.latitude,
      longitude: respostaClima.localizacao?.longitude,
      previsao: respostaClima.previsao ?? [],
      precipitacaoTotalMm: respostaClima.totais?.precipitacao_7_dias_mm ?? null,
      diasTotal: (respostaClima.previsao ?? []).length,
    });
  }, [terrenoId, encerrarSessao]);

  // Recarrega sempre que a propriedade selecionada mudar.
  useEffect(() => {
    carregar();
  }, [carregar]);

  const matricula = resumo?.matricula || matriculaParam;
  const atualizadoEm =
    estado.tipo === "ok" ? formatarAtualizadoEm(estado.atualizadoEm) : null;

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
        <Text style={agroStyles.headerTitle}>Clima</Text>
      </View>

      {estado.tipo === "carregando" && (
        <View style={agroStyles.centro}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={agroStyles.centroTexto}>Carregando dados climáticos...</Text>
        </View>
      )}

      {estado.tipo === "erro" && (
        <View style={agroStyles.centro}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTexto}>
            Não foi possível carregar os dados climáticos.
          </Text>
          <TouchableOpacity onPress={carregar} style={agroStyles.retryButton}>
            <Text style={agroStyles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      )}

      {estado.tipo === "indisponivel" && (
        <View style={agroStyles.centro}>
          <Ionicons name="location-outline" size={40} color={colors.medium} />
          <Text style={agroStyles.centroTitulo}>Dados climáticos indisponíveis</Text>
          <Text style={agroStyles.centroTexto}>{estado.motivo}</Text>
        </View>
      )}

      {estado.tipo === "ok" && (
        <ScrollView contentContainerStyle={agroStyles.conteudo}>
          <View style={agroStyles.card}>
            {!!matricula && (
              <Text style={styles.terrenoTitulo}>Terreno {matricula}</Text>
            )}

            <View style={agroStyles.linha}>
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <Text style={agroStyles.linhaLabel}>Localização</Text>
            </View>
            <Text style={agroStyles.linhaValor}>
              {typeof estado.latitude === "number" && typeof estado.longitude === "number"
                ? `${estado.latitude.toFixed(4)}, ${estado.longitude.toFixed(4)}`
                : "-"}
            </Text>

            {(resumo?.altura_min != null || resumo?.altura_max != null) && (
              <>
                <View style={[agroStyles.linha, styles.linhaComEspaco]}>
                  <Ionicons name="triangle-outline" size={18} color={colors.primary} />
                  <Text style={agroStyles.linhaLabel}>Altitude</Text>
                </View>
                <Text style={agroStyles.linhaValor}>
                  {resumo?.altura_min ?? "-"} – {resumo?.altura_max ?? "-"} m
                </Text>
              </>
            )}
          </View>

          <Text style={agroStyles.secaoTitulo}>Previsão</Text>
          <Text style={agroStyles.secaoAviso}>
            Precipitação prevista -- estimativa, não é garantia de chuva.
          </Text>

          {estado.previsao.map((dia, indice) => (
            <View key={dia.data} style={styles.diaCard}>
              <View style={styles.diaCabecalho}>
                <Text style={styles.diaLabel}>{rotuloDia(dia.data, indice)}</Text>
                <Text style={styles.diaData}>{dia.data}</Text>
              </View>
              <View style={styles.diaLinha}>
                <Text style={styles.diaTempMax}>
                  {formatarTemperatura(dia.temperatura_max_c)}
                </Text>
                <Text style={styles.diaTempMin}>
                  {formatarTemperatura(dia.temperatura_min_c)}
                </Text>
                <View style={styles.diaChuva}>
                  <Ionicons name="rainy-outline" size={16} color={colors.primary} />
                  <Text style={styles.diaChuvaTexto}>
                    {formatarPrecipitacao(dia.precipitacao_mm)}
                  </Text>
                </View>
              </View>
            </View>
          ))}

          {estado.precipitacaoTotalMm != null && (
            <View style={styles.totalCard}>
              <Ionicons name="rainy" size={22} color={colors.white} />
              <View style={{ flex: 1 }}>
                <Text style={styles.totalLabel}>Chuva prevista</Text>
                <Text style={styles.totalSublabel}>
                  Próximos {estado.diasTotal || 7} dias
                </Text>
              </View>
              <Text style={styles.totalValor}>
                {formatarPrecipitacao(estado.precipitacaoTotalMm)}
              </Text>
            </View>
          )}

          <Text style={agroStyles.fonteTexto}>
            Fonte: {estado.fonte}
            {atualizadoEm ? ` • Atualizado em: ${atualizadoEm}` : ""}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  terrenoTitulo: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 14,
  },
  linhaComEspaco: {
    marginTop: 14,
  },
  diaCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    ...shadow,
  },
  diaCabecalho: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  diaLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  diaData: {
    fontSize: 12,
    color: colors.medium,
  },
  diaLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  diaTempMax: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  diaTempMin: {
    fontSize: 16,
    color: colors.medium,
  },
  diaChuva: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
  },
  diaChuvaTexto: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  totalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 18,
    marginTop: 10,
    marginBottom: 16,
    ...shadow,
  },
  totalLabel: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  totalSublabel: {
    color: colors.light,
    fontSize: 12,
    marginTop: 2,
  },
  totalValor: {
    color: colors.white,
    fontSize: 22,
    fontWeight: "700",
  },
});
