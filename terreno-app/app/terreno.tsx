import { useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import { WebView } from "react-native-webview";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadow, radius } from "../src/theme/colors";
import { limparSessao } from "../src/services/auth";

const VERTENTE_WEB_URL = "https://vertent-web.vercel.app";

export default function Terreno() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const url = typeof params.url === "string" ? params.url : "";
  const matricula =
    typeof params.matricula === "string" ? params.matricula : "";
  // ETAPA AGRO 1 -- id numérico do terreno (ver buildTerrenoParams/
  // buildTerrenoParamsDeLista em services/auth.js). Ausente numa
  // sessão antiga/backend sem JWT: o botão 🌱 Agro avisa em vez de
  // navegar para uma tela quebrada.
  const terrenoId =
    typeof params.id === "string" && params.id ? params.id : "";
  const area = typeof params.area === "string" ? params.area : "";
  // Opcional: ausente (terreno antigo) exibe a área exatamente como
  // antes, sem sufixo.
  const areaUnidade =
    typeof params.area_unidade === "string" ? params.area_unidade : "";
  const perimetro =
    typeof params.perimetro === "string" ? params.perimetro : "";
  const alturaMax =
    typeof params.altura_max === "string" ? params.altura_max : "";
  const alturaMin =
    typeof params.altura_min === "string" ? params.altura_min : "";

  // Pontos/confrontantes agora são buscados pelo próprio Vertente Web
  // (GET /terreno-publico/:matricula), não precisam mais passar pelo
  // app.

  const [webviewError, setWebviewError] = useState(false);
  // O Vertent-Web (dentro da WebView) avisa por postMessage quando abre
  // ou fecha a Planta/Memorial -- ver App.jsx (avisarAppNativo). O
  // cabeçalho e o card "Informações Técnicas" abaixo são Views do
  // React Native, desenhados por CIMA da WebView; nenhum CSS/z-index
  // dentro da página consegue escondê-los, só essa mensagem.
  const [documentoAberto, setDocumentoAberto] = useState(false);

  // VERSÃO WEB -- no navegador não existe WebView: o Vertent-Web é
  // mostrado num <iframe> e a mesma mensagem chega por window.postMessage
  // (ver avisarAppNativo em vertent-web/src/App.jsx). Só aceita
  // mensagens vindas do próprio Vertent-Web.
  const ehWeb = Platform.OS === "web";
  const [iframeCarregando, setIframeCarregando] = useState(true);

  useEffect(() => {
    if (!ehWeb || typeof window === "undefined") return;
    const aoReceber = (event: MessageEvent) => {
      if (event.origin !== VERTENTE_WEB_URL) return;
      if (typeof event.data !== "string") return;
      handleMensagemWebView({ nativeEvent: { data: event.data } });
    };
    window.addEventListener("message", aoReceber);
    return () => window.removeEventListener("message", aoReceber);
  }, [ehWeb]);

  function handleMensagemWebView(event: { nativeEvent: { data: string } }) {
    try {
      const mensagem = JSON.parse(event.nativeEvent.data);
      if (mensagem?.tipo === "vertent-documento") {
        setDocumentoAberto(!!mensagem.aberto);
      }
    } catch {
      // Mensagem em formato inesperado -- ignora, não deve derrubar a tela.
    }
  }

  // Planta e Memorial são PDFs hospedados fora do app; o próprio
  // Vertente Web (dentro desta WebView) tem os botões que tentam abrir
  // esses links. Em vez de deixar a WebView navegar pra lá (o que faz
  // o Android/iOS tentar BAIXAR o arquivo, já que é um link de arquivo
  // puro, não uma página) e "engolir" a visualização do terreno que
  // estava embaixo, interceptamos e abrimos numa tela própria do app
  // (pdf-viewer), com seu próprio botão de voltar -- o terreno continua
  // carregado por trás, do jeito que estava.
  function handleShouldStartLoadWithRequest(request: { url: string }): boolean {
    const ehPdf = /\.pdf(\?|#|$)/i.test(request.url);
    if (!ehPdf) return true;

    const nomeArquivo = request.url.split("/").pop()?.split("?")[0] ?? "";
    const titulo = /memorial/i.test(nomeArquivo)
      ? "Memorial Descritivo"
      : /planta/i.test(nomeArquivo)
        ? "Planta"
        : "Documento";

    router.push({ pathname: "/pdf-viewer", params: { url: request.url, titulo } });
    return false;
  }

  // O app NÃO abre o .glb diretamente.
  // Ele abre o Vertente Web e passa o GLB pela query ?url=... e a
  // matrícula do terreno por ?matricula=... . O Vertente Web (já
  // implementado) usa a matrícula pra buscar sozinho, direto no
  // Backend (GET /terreno-publico/:matricula), tudo que precisa:
  // origin_x/y, pontos e confrontantes -- e tem seu PRÓPRIO botão de
  // alternar pro modo confrontantes dentro da própria WebView. Por
  // isso não mandamos mais `modo`/`pontos`/`confrontantes` daqui: a
  // Web ignora esses parâmetros e já resolve tudo sozinha só com a
  // matrícula.
  const viewerUrl = url
    ? `${VERTENTE_WEB_URL}/?url=${encodeURIComponent(url)}&matricula=${encodeURIComponent(matricula)}`
    : "";

  // [LOG TEMPORÁRIO DE DIAGNÓSTICO] Investigação: confrontantes
  // cadastrados no Admin não aparecem no app. Sem CPF/senha/token --
  // só a matrícula (já visível na tela) e a URL montada. Remover
  // depois que o diagnóstico for confirmado.
  if (viewerUrl) {
    console.log(`[APP] matrícula enviada para a Web: ${matricula}`);
    console.log(`[APP] URL aberta na WebView: ${viewerUrl}`);
  }

  // Se a WebView recarregar (nova matrícula/URL), garante que não fique
  // "travada" achando que ainda há um documento aberto da tela anterior.
  useEffect(() => {
    setDocumentoAberto(false);
    setIframeCarregando(true);
  }, [viewerUrl]);

  function handleRecarregar() {
    setWebviewError(false);
  }

  // Volta para a lista de propriedades. Usa o histórico quando existe
  // (quando o terreno foi aberto a partir da lista); caso contrário --
  // ex.: app antigo que abriu o terreno direto -- vai para a lista.
  function handleVoltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/propriedades");
    }
  }

  async function handleLogout() {
    await limparSessao();
    router.replace("/login");
  }

  // ETAPA AGRO 1 -- abre o módulo Agro para a propriedade JÁ
  // selecionada (não pede CPF/matrícula/coordenadas de novo).
  function handleAbrirAgro() {
    if (!terrenoId) {
      Alert.alert(
        "",
        "Não foi possível identificar esta propriedade para o módulo Agro. Volte e abra a propriedade novamente."
      );
      return;
    }
    router.push({ pathname: "/agro", params: { terrenoId, matricula } });
  }

  return (
    <View style={styles.container}>
      {!documentoAberto && (
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerEsquerda}>
              <TouchableOpacity
                onPress={handleVoltar}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.voltar}
              >
                <Ionicons name="chevron-back" size={24} color={colors.white} />
              </TouchableOpacity>
              <View>
                <Text style={styles.headerSubtitle}>Registro do Terreno</Text>
                <Text style={styles.headerTitle}>Matrícula • {matricula}</Text>
              </View>
            </View>
            <View style={styles.headerDireita}>
              <TouchableOpacity
                onPress={handleAbrirAgro}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.botaoAgro}
                activeOpacity={0.8}
              >
                <Ionicons name="leaf-outline" size={14} color={colors.white} />
                <Text style={styles.botaoAgroTexto}>Agro</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleLogout}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="log-out-outline" size={22} color={colors.white} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {viewerUrl && !webviewError && ehWeb ? (
        <View style={styles.webview}>
          <iframe
            key={viewerUrl}
            src={viewerUrl}
            title="Terreno 3D"
            allow="fullscreen"
            onLoad={() => setIframeCarregando(false)}
            style={{ border: 0, width: "100%", height: "100%", display: "block" }}
          />
          {iframeCarregando && (
            <View style={[styles.loading, styles.loadingSobreposto]}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Carregando terreno...</Text>
            </View>
          )}
        </View>
      ) : viewerUrl && !webviewError ? (
        <WebView
          key={viewerUrl}
          source={{ uri: viewerUrl }}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={["*"]}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Carregando terreno...</Text>
            </View>
          )}
          onError={(event) => {
            console.log("Erro no WebView:", event.nativeEvent);
            setWebviewError(true);
          }}
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onMessage={handleMensagemWebView}
          style={styles.webview}
        />
      ) : (
        <View style={styles.loading}>
          <Text style={styles.errorText}>
            {webviewError
              ? "Não foi possível carregar os dados do terreno."
              : "Não foi possível localizar o modelo do terreno."}
          </Text>
          {webviewError && (
            <TouchableOpacity onPress={handleRecarregar} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {!documentoAberto && (
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="analytics-outline" size={16} color={colors.primary} />
            <Text style={styles.cardTitle}>Informações Técnicas</Text>
          </View>

          <View style={styles.grid}>
            <Info label="Área" value={area && areaUnidade ? `${area} ${areaUnidade}` : area} />
            <Info label="Perímetro" value={perimetro} />
            <Info label="Altura Máx." value={alturaMax} />
            <Info label="Altura Mín." value={alturaMin} />
          </View>
        </View>
      )}
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || "-"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
    zIndex: 10,
  },
  headerSubtitle: {
    color: colors.light,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  headerEsquerda: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  voltar: {
    marginLeft: -6,
  },
  headerDireita: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  botaoAgro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  botaoAgroTexto: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  headerTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 2,
  },
  webview: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  loadingSobreposto: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  loadingText: {
    marginTop: 12,
    color: colors.white,
    fontSize: 14,
  },
  errorText: {
    color: colors.white,
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: 30,
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  retryButtonText: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  card: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: radius.lg,
    padding: 18,
    ...shadow,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  infoBox: {
    width: "48%",
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.medium,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.ink,
  },
});
