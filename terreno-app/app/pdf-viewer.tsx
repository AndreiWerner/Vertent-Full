import { useState } from "react";
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadow, radius } from "../src/theme/colors";

// Mesma solução já usada no Vertente Web: em vez de navegar direto
// para a URL do PDF (o que faz o WebView/navegador baixar o arquivo em
// vez de exibi-lo -- nem todo WebView tem visualizador de PDF
// embutido), navega para uma página HTML que busca e desenha o PDF
// por conta própria. Como a página em si não "é" um arquivo, nunca é
// interpretada como download.
function paraUrlDeVisualizacao(url: string): string {
  return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
}

export default function PdfViewer() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const url = typeof params.url === "string" ? params.url : "";
  const titulo = typeof params.titulo === "string" ? params.titulo : "Documento";

  const [erro, setErro] = useState(false);
  const [key, setKey] = useState(0);

  function handleTentarNovamente() {
    setErro(false);
    setKey((k) => k + 1);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.voltar}
        >
          <Ionicons name="chevron-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {titulo}
        </Text>
      </View>

      {!url ? (
        <View style={styles.loading}>
          <Text style={styles.errorText}>Nenhum documento informado.</Text>
        </View>
      ) : erro ? (
        <View style={styles.loading}>
          <Text style={styles.errorText}>Não foi possível carregar o documento.</Text>
          <TouchableOpacity onPress={handleTentarNovamente} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : Platform.OS === "web" ? (
        // VERSÃO WEB -- sem WebView no navegador; mesmo visualizador
        // (Google Docs Viewer) dentro de um <iframe>.
        <View style={styles.webview}>
          <iframe
            key={key}
            src={paraUrlDeVisualizacao(url)}
            title={titulo}
            style={{ border: 0, width: "100%", height: "100%", display: "block" }}
          />
        </View>
      ) : (
        <WebView
          key={key}
          source={{ uri: paraUrlDeVisualizacao(url) }}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={["*"]}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Carregando documento...</Text>
            </View>
          )}
          onError={() => setErro(true)}
          style={styles.webview}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
  },
  voltar: {
    marginLeft: -6,
  },
  headerTitle: {
    flex: 1,
    color: colors.white,
    fontSize: 17,
    fontWeight: "600",
  },
  webview: {
    flex: 1,
    backgroundColor: colors.white,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
    paddingHorizontal: 30,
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
});
