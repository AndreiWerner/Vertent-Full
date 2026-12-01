// app/agro/index.tsx
//
// 🌱 MÓDULO AGRO. Tela hub: recebe o terrenoId da propriedade JÁ
// selecionada (ver app/terreno.tsx -> handleAbrirAgro) e dá acesso a
// todos os módulos do Backend (clima, cafeicultura, culturas, solo,
// pecuária, mercado e análise integrada). Cada card só navega -- toda
// a lógica/regra de negócio continua nos respectivos services e no
// Backend.

import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../../src/theme/colors";
import { agroStyles } from "../../src/theme/agroScreenStyles";
import { OrganicBackdrop } from "../../src/components/OrganicBackdrop";

// "lib" indica de qual biblioteca (já usada no projeto) vem o ícone --
// só a Pecuária usa MaterialCommunityIcons, pelo ícone de gado ("cow");
// as demais seguem no Ionicons, como já era.
const MODULOS = [
  {
    rota: "/agro/clima",
    icone: "rainy-outline" as const,
    lib: "ion" as const,
    titulo: "Clima",
    subtitulo: "Previsão de temperatura e chuva para os próximos dias",
  },
  {
    rota: "/agro/cafeicultura",
    icone: "cafe-outline" as const,
    lib: "ion" as const,
    titulo: "Cafeicultura",
    subtitulo: "Potencial da propriedade para o cultivo de café",
  },
  {
    rota: "/agro/culturas",
    icone: "leaf-outline" as const,
    lib: "ion" as const,
    titulo: "Culturas",
    subtitulo: "Culturas com enquadramento no zoneamento agrícola (ZARC)",
  },
  {
    rota: "/agro/solo",
    icone: "flower-outline" as const,
    lib: "ion" as const,
    titulo: "Solo e Fertilidade",
    subtitulo: "Estimativa regional de textura, pH e nutrientes",
  },
  {
    rota: "/agro/pecuaria",
    icone: "cow" as const,
    lib: "mci" as const,
    titulo: "Pecuária",
    subtitulo: "Potencial por modalidade: corte, leite, ovinos, caprinos e equinos",
  },
  {
    rota: "/agro/mercado",
    icone: "cash-outline" as const,
    lib: "ion" as const,
    titulo: "Mercado",
    subtitulo: "Cotação do café (CEPEA/ESALQ)",
  },
  {
    rota: "/agro/analise",
    icone: "hardware-chip-outline" as const,
    lib: "ion" as const,
    titulo: "Análise da Propriedade",
    subtitulo: "Resumo consolidado de todos os módulos, com interpretação por IA",
  },
];

export default function Agro() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrenoId =
    typeof params.terrenoId === "string" ? params.terrenoId : "";
  const matricula =
    typeof params.matricula === "string" ? params.matricula : "";

  function handleAbrirModulo(rota: string) {
    router.push({ pathname: rota as any, params: { terrenoId, matricula } });
  }

  return (
    <View style={styles.screen}>
      <OrganicBackdrop />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.voltar}
        >
          <Ionicons name="chevron-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerSubtitle}>
            {matricula ? `Matrícula • ${matricula}` : "Propriedade selecionada"}
          </Text>
          <View style={styles.headerTituloLinha}>
            <Ionicons name="leaf-outline" size={20} color={colors.white} />
            <Text style={styles.headerTitle}>Agro</Text>
          </View>
        </View>
      </View>

      <View style={styles.conteudo}>
        <Text style={styles.secaoTitulo}>Módulos da propriedade</Text>

        <View style={agroStyles.grid}>
          {MODULOS.map((modulo) => (
            <TouchableOpacity
              key={modulo.rota}
              onPress={() => handleAbrirModulo(modulo.rota)}
              activeOpacity={0.85}
              style={agroStyles.gridCard}
            >
              <View style={agroStyles.gridIconWrap}>
                {modulo.lib === "mci" ? (
                  <MaterialCommunityIcons name={modulo.icone} size={26} color={colors.primary} />
                ) : (
                  <Ionicons name={modulo.icone} size={26} color={colors.primary} />
                )}
              </View>
              <Text style={agroStyles.gridTitulo}>{modulo.titulo}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.dark,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 56,
    paddingBottom: 18,
    paddingHorizontal: 24,
  },
  voltar: {
    marginLeft: -6,
  },
  headerSubtitle: {
    color: colors.light,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  headerTituloLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 22,
    fontWeight: "700",
  },
  conteudo: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  secaoTitulo: {
    color: colors.light,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 4,
  },
});
