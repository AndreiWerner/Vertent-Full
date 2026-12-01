import { Stack, usePathname } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { Alert, Platform, View, Text, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../src/theme/colors";

// VERSÃO WEB -- no navegador o Alert.alert do React Native não mostra
// nada (no react-native-web ele não faz nada). As telas do app só usam
// avisos simples (sem botões), então na web eles viram window.alert.
// No celular nada muda.
if (Platform.OS === "web" && typeof window !== "undefined") {
  Alert.alert = (titulo?: string, mensagem?: string) => {
    const texto = [titulo, mensagem].filter(Boolean).join("\n\n");
    if (texto) window.alert(texto);
  };
}

// Todas as telas aparecem dentro da moldura de celular no computador,
// com o painel de apresentação ao lado. Só em tela pequena (largura
// menor que 700px, ex.: celular abrindo o link) ocupam a tela inteira.

type Recurso = { icone: keyof typeof Ionicons.glyphMap; texto: string };
type Conteudo = { titulo: string; slogan: string; recursos: Recurso[]; dica: string };

// Painel padrão (login, propriedades etc.)
const PADRAO: Conteudo = {
  titulo: "Vertent",
  slogan:
    "Do levantamento topográfico às decisões no campo: o terreno da sua propriedade em 3D, com documentos e informações agrícolas em um só lugar.",
  recursos: [
    { icone: "cube-outline", texto: "Terreno em 3D com divisas e confrontantes" },
    { icone: "document-text-outline", texto: "Planta e memorial descritivo da propriedade" },
    { icone: "partly-sunny-outline", texto: "Clima, culturas (ZARC), solo e pecuária pela localização do terreno" },
    { icone: "trending-up-outline", texto: "Mercado do café arábica e conilon" },
    { icone: "analytics-outline", texto: "Análise integrada da propriedade" },
  ],
  dica:
    "Use o app ao lado como no celular. No modo demonstração, os dados são de um terreno cadastrado para teste.",
};

// Painel da tela do terreno 3D -- explica cada botão da tela.
const TERRENO: Conteudo = {
  titulo: "Terreno em 3D",
  slogan:
    "O modelo é gerado a partir do levantamento topográfico real, com a ortofoto de satélite aplicada sobre o relevo.",
  recursos: [
    { icone: "move-outline", texto: "Arraste para girar, use a roda do mouse para aproximar e o botão direito para mover" },
    { icone: "people-outline", texto: "Confrontantes: mostra as divisas e os vizinhos de cada trecho do perímetro" },
    { icone: "map-outline", texto: "Planta: abre a planta topográfica oficial do imóvel" },
    { icone: "document-text-outline", texto: "Memorial: abre o memorial descritivo com vértices e azimutes" },
    { icone: "leaf-outline", texto: "Agro: clima, culturas, solo, pecuária, café e análise da propriedade" },
    { icone: "stats-chart-outline", texto: "Informações técnicas: área, perímetro e cotas máxima e mínima" },
  ],
  dica: "Os dados técnicos vêm do memorial descritivo cadastrado pelo topógrafo.",
};

// Painel do módulo Agro.
const AGRO: Conteudo = {
  titulo: "Vertent Agro",
  slogan:
    "Informações agrícolas calculadas pela localização exata do terreno, para apoiar as decisões no campo.",
  recursos: [
    { icone: "partly-sunny-outline", texto: "Clima: condições atuais e previsão para a propriedade" },
    { icone: "cafe-outline", texto: "Café: indicadores da cafeicultura na região" },
    { icone: "leaf-outline", texto: "Culturas: aptidão e janelas de plantio pelo zoneamento (ZARC)" },
    { icone: "layers-outline", texto: "Solo: características do solo na localização do terreno" },
    { icone: "paw-outline", texto: "Pecuária: indicadores para a criação na região" },
    { icone: "trending-up-outline", texto: "Mercado: cotações do café arábica e conilon" },
    { icone: "analytics-outline", texto: "Análise: visão integrada da propriedade" },
  ],
  dica: "Toque em uma das áreas no app ao lado para ver os detalhes.",
};

// Painel do visualizador de documentos.
const DOCUMENTO: Conteudo = {
  titulo: "Documentos",
  slogan: "A planta e o memorial descritivo do imóvel, direto no app, sem precisar baixar arquivos.",
  recursos: [
    { icone: "map-outline", texto: "Planta: desenho do perímetro, vértices e confrontantes" },
    { icone: "document-text-outline", texto: "Memorial: descrição técnica de cada divisa do imóvel" },
    { icone: "arrow-back-outline", texto: "Use Voltar no topo para retornar ao terreno 3D" },
  ],
  dica: "Os documentos são os mesmos entregues pelo topógrafo responsável.",
};

function conteudoDaRota(pathname: string): Conteudo {
  if (pathname.startsWith("/terreno")) return TERRENO;
  if (pathname.startsWith("/agro")) return AGRO;
  if (pathname.startsWith("/pdf-viewer")) return DOCUMENTO;
  return PADRAO;
}

export default function Layout() {
  const stack = <Stack screenOptions={{ headerShown: false }} />;

  // Celular (app nativo): exatamente como antes.
  if (Platform.OS !== "web") return stack;

  return <MolduraWeb>{stack}</MolduraWeb>;
}

// VERSÃO WEB -- as telas foram desenhadas para celular. No computador
// elas aparecem numa moldura de celular centralizada, com um painel de
// apresentação ao lado; em tela pequena (ou no terreno 3D) ocupam tudo.
// A árvore de componentes é sempre a mesma -- só os estilos mudam --
// para a navegação (Stack) nunca ser remontada ao trocar de tela.
function MolduraWeb({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const pathname = usePathname();

  const telaCheia = width < 700;
  const conteudo = conteudoDaRota(pathname);
  const mostrarApresentacao = !telaCheia && width >= 1000;
  // O celular é desenhado sempre no tamanho de um aparelho real
  // (390x844 de tela) e depois reduzido por escala para caber na
  // janela -- assim nada fica espremido nem com rolagem a mais.
  const espacoVertical = height - 40;
  const espacoHorizontal = mostrarApresentacao ? width - 560 : width - 40;
  const escala = Math.max(
    0.55,
    Math.min(1, espacoVertical / MOLDURA_ALTURA, espacoHorizontal / MOLDURA_LARGURA),
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.getElementById("vertent-moldura-css")) return;
    const css = document.createElement("style");
    css.id = "vertent-moldura-css";
    // Esconde as barras de rolagem dentro do celular (como num aparelho real).
    css.textContent =
      "#vertent-moldura *{scrollbar-width:none}" +
      "#vertent-moldura *::-webkit-scrollbar{display:none}";
    document.head.appendChild(css);
  }, []);

  return (
    <View style={styles.pagina}>
      {!telaCheia && <CurvasDeNivel />}

      {mostrarApresentacao && (
        <View style={styles.apresentacao}>
          <View style={styles.selo}>
            <Ionicons name="globe-outline" size={13} color={colors.light} />
            <Text style={styles.seloTexto}>Versão web do app</Text>
          </View>

          <Text style={styles.marca}>{conteudo.titulo}</Text>
          <Text style={styles.slogan}>{conteudo.slogan}</Text>

          <View style={styles.recursos}>
            {conteudo.recursos.map((r) => (
              <View key={r.texto} style={styles.recurso}>
                <View style={styles.recursoIcone}>
                  <Ionicons name={r.icone} size={18} color={colors.light} />
                </View>
                <Text style={styles.recursoTexto}>{r.texto}</Text>
              </View>
            ))}
          </View>

          <View style={styles.dica}>
            <MaterialCommunityIcons name="gesture-tap" size={18} color={colors.light} />
            <Text style={styles.dicaTexto}>{conteudo.dica}</Text>
          </View>
        </View>
      )}

      {telaCheia ? (
        <View style={styles.molduraCheia}>{children}</View>
      ) : (
        <View
          style={{
            width: MOLDURA_LARGURA * escala,
            height: MOLDURA_ALTURA * escala,
          }}
        >
          <View
            nativeID="vertent-moldura"
            style={[
              styles.moldura,
              {
                left: (MOLDURA_LARGURA * escala - MOLDURA_LARGURA) / 2,
                top: (MOLDURA_ALTURA * escala - MOLDURA_ALTURA) / 2,
                transform: [{ scale: escala }],
              },
            ]}
          >
            {children}
          </View>
        </View>
      )}
    </View>
  );
}

// Fundo decorativo com anéis concêntricos, lembrando curvas de nível
// (mesma ideia do OrganicBackdrop, só com Views).
function CurvasDeNivel() {
  const aneis = [260, 420, 580, 740, 900, 1060];
  const centros = [
    { top: 0, left: 0 },
    { bottom: 0, right: 0 },
  ];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {centros.map((pos, i) => (
        <View key={i} style={[styles.centroAneis, pos]}>
          {aneis.map((d) => (
            <View
              key={d}
              style={[
                styles.anel,
                { width: d, height: d, left: -d / 2, top: -d / 2 },
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

// Tamanho do aparelho na moldura: tela de 390x844 (iPhone 14/15)
// mais 12px de borda de cada lado.
const BORDA_MOLDURA = 12;
const MOLDURA_LARGURA = 390 + BORDA_MOLDURA * 2;
const MOLDURA_ALTURA = 844 + BORDA_MOLDURA * 2;

const styles = StyleSheet.create({
  pagina: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 72,
    backgroundColor: colors.dark,
    overflow: "hidden",
  },
  centroAneis: {
    position: "absolute",
    width: 0,
    height: 0,
  },
  anel: {
    position: "absolute",
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(149, 213, 178, 0.10)",
  },
  apresentacao: {
    maxWidth: 460,
    flexShrink: 1,
  },
  selo: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "rgba(149, 213, 178, 0.12)",
    marginBottom: 18,
  },
  seloTexto: {
    color: colors.light,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  marca: {
    color: colors.white,
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1,
  },
  slogan: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 17,
    lineHeight: 26,
    marginTop: 12,
  },
  recursos: {
    marginTop: 28,
    gap: 12,
  },
  recurso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  recursoIcone: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(149, 213, 178, 0.12)",
  },
  recursoTexto: {
    color: colors.white,
    fontSize: 15,
    flexShrink: 1,
  },
  dica: {
    flexDirection: "row",
    gap: 10,
    marginTop: 36,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  dicaTexto: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    lineHeight: 20,
    flexShrink: 1,
  },
  moldura: {
    position: "absolute",
    width: MOLDURA_LARGURA,
    height: MOLDURA_ALTURA,
    borderRadius: 54,
    borderWidth: BORDA_MOLDURA,
    borderColor: "#0B1A12",
    overflow: "hidden",
    backgroundColor: colors.dark,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 30 },
    shadowOpacity: 0.45,
    shadowRadius: 60,
  },
  molduraCheia: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
