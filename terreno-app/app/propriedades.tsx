import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadow, radius } from "../src/theme/colors";
import { OrganicBackdrop } from "../src/components/OrganicBackdrop";
import {
  carregarSessao,
  limparSessao,
  listarTerrenos,
  adicionarTerreno,
  obterUrlTerreno,
  buildTerrenoParamsDeLista,
  sessaoExpirada,
} from "../src/services/auth";

type Propriedade = {
  id: number | string;
  matricula: string;
  area?: number | null;
  area_unidade?: string | null;
  perimetro?: number | null;
  altura_max?: number | null;
  altura_min?: number | null;
  url_terreno?: string | null;
};

// Formatação pt-BR só para exibição (5.7985 -> "5,7985"). Não altera
// nenhum valor enviado para a tela do terreno nem para o Backend.
function formatarNumero(valor?: number | null) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  if (!Number.isFinite(n)) return null;
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

function formatarArea(p: Propriedade) {
  const n = formatarNumero(p.area);
  if (!n) return "-";
  return p.area_unidade ? `${n} ${p.area_unidade}` : n;
}

function formatarPerimetro(p: Propriedade) {
  const n = formatarNumero(p.perimetro);
  return n ? `${n} m` : "-";
}

export default function Propriedades() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const nome = typeof params.nome === "string" ? params.nome : "";

  const [token, setToken] = useState<string | null>(null);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // id da propriedade que está sendo aberta -- trava só aquele botão
  const [abrindoId, setAbrindoId] = useState<string | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [novaMatricula, setNovaMatricula] = useState("");
  const [adicionando, setAdicionando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const encerrarSessao = useCallback(async () => {
    await limparSessao();
    router.replace("/login");
  }, [router]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);

    const sessao = await carregarSessao();

    if (!sessao?.token) {
      // Sem token não há como consultar as propriedades do usuário --
      // pede login de novo (é o que também acontece numa sessão salva
      // por uma versão anterior do app).
      await encerrarSessao();
      return;
    }

    setToken(sessao.token);

    const resultado = await listarTerrenos(sessao.token);

    if (!resultado.ok) {
      if (sessaoExpirada(resultado.status)) {
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setErro(resultado.error ?? "Não foi possível carregar suas propriedades.");
      setCarregando(false);
      return;
    }

    setPropriedades(resultado.terrenos);
    setCarregando(false);
  }, [encerrarSessao]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function handleAbrir(p: Propriedade) {
    if (abrindoId) return; // evita múltiplos cliques

    const chave = String(p.id ?? p.matricula);
    setAbrindoId(chave);

    // A lista não traz a URL do GLB; ela vem do endpoint público que
    // já existe. Se um dia a lista passar a trazer, este fetch é
    // pulado automaticamente.
    const url = p.url_terreno ?? (await obterUrlTerreno(p.matricula));

    setAbrindoId(null);

    if (!url) {
      Alert.alert(
        "",
        "O modelo 3D desta propriedade ainda não está disponível. Fale com o responsável técnico."
      );
      return;
    }

    // `push` (e não `replace`) para o botão voltar da tela do terreno
    // trazer de volta a esta lista.
    router.push({
      pathname: "/terreno",
      params: buildTerrenoParamsDeLista(p, url),
    });
  }

  async function handleAdicionar() {
    if (adicionando) return; // evita múltiplos cliques

    const matricula = novaMatricula.trim();

    if (!matricula) {
      setErroModal("Informe uma matrícula.");
      return;
    }

    if (!token) {
      await encerrarSessao();
      return;
    }

    setAdicionando(true);
    setErroModal(null);

    const resultado = await adicionarTerreno(token, matricula);

    setAdicionando(false);

    if (!resultado.ok) {
      if (sessaoExpirada(resultado.status)) {
        setModalAberto(false);
        Alert.alert("", "Sua sessão expirou. Faça login novamente.");
        await encerrarSessao();
        return;
      }
      setErroModal(resultado.error ?? "Não foi possível adicionar a propriedade.");
      return;
    }

    setModalAberto(false);
    setNovaMatricula("");
    Alert.alert("", "Propriedade adicionada com sucesso.");

    // Recarrega para a nova propriedade já aparecer e poder ser aberta.
    carregar();
  }

  function abrirModal() {
    setNovaMatricula("");
    setErroModal(null);
    setModalAberto(true);
  }

  return (
    <View style={styles.screen}>
      <OrganicBackdrop />

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          {!!nome && <Text style={styles.ola}>Olá, {nome}</Text>}
          <Text style={styles.titulo}>Minhas propriedades</Text>
        </View>
        <TouchableOpacity
          onPress={encerrarSessao}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="log-out-outline" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>

      {carregando ? (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={colors.light} />
          <Text style={styles.centroTexto}>Carregando propriedades...</Text>
        </View>
      ) : erro ? (
        <View style={styles.centro}>
          <Text style={styles.centroTexto}>{erro}</Text>
          <TouchableOpacity onPress={carregar} style={styles.botaoSecundario}>
            <Text style={styles.botaoSecundarioTexto}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.lista}>
          {propriedades.length === 0 && (
            <View style={styles.vazio}>
              <Ionicons name="map-outline" size={34} color={colors.light} />
              <Text style={styles.vazioTexto}>
                Você ainda não tem propriedades associadas.
              </Text>
            </View>
          )}

          {propriedades.map((p) => {
            const chave = String(p.id ?? p.matricula);
            const abrindo = abrindoId === chave;

            return (
              <View key={chave} style={styles.card}>
                <Text style={styles.cardMatriculaLabel}>Matrícula</Text>
                <Text style={styles.cardMatricula}>{p.matricula}</Text>

                <View style={styles.linhaDados}>
                  <Dado label="Área" valor={formatarArea(p)} />
                  <Dado label="Perímetro" valor={formatarPerimetro(p)} />
                </View>

                <TouchableOpacity
                  onPress={() => handleAbrir(p)}
                  disabled={!!abrindoId}
                  activeOpacity={0.85}
                  style={[styles.botao, !!abrindoId && styles.botaoDesabilitado]}
                >
                  {abrindo && (
                    <ActivityIndicator
                      size="small"
                      color={colors.white}
                      style={{ marginRight: 8 }}
                    />
                  )}
                  <Text style={styles.botaoTexto}>
                    {abrindo ? "Abrindo..." : "Abrir terreno"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <TouchableOpacity
            onPress={abrirModal}
            activeOpacity={0.85}
            style={styles.adicionar}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.white} />
            <Text style={styles.adicionarTexto}>Adicionar propriedade</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <Modal
        visible={modalAberto}
        transparent
        animationType="fade"
        onRequestClose={() => !adicionando && setModalAberto(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalFundo}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitulo}>Adicionar propriedade</Text>
            <Text style={styles.modalSubtitulo}>
              Informe a matrícula da propriedade
            </Text>

            <Text style={styles.label}>Matrícula</Text>
            <TextInput
              placeholder="Ex: 00123"
              placeholderTextColor="#9CA8A2"
              value={novaMatricula}
              onChangeText={(t) => {
                setNovaMatricula(t);
                if (erroModal) setErroModal(null);
              }}
              editable={!adicionando}
              autoFocus
              style={styles.input}
            />

            {!!erroModal && <Text style={styles.erroTexto}>{erroModal}</Text>}

            <TouchableOpacity
              onPress={handleAdicionar}
              disabled={adicionando}
              activeOpacity={0.85}
              style={[styles.botao, adicionando && styles.botaoDesabilitado]}
            >
              {adicionando && (
                <ActivityIndicator
                  size="small"
                  color={colors.white}
                  style={{ marginRight: 8 }}
                />
              )}
              <Text style={styles.botaoTexto}>
                {adicionando ? "Adicionando..." : "Adicionar"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setModalAberto(false)}
              disabled={adicionando}
              style={styles.cancelar}
            >
              <Text style={styles.cancelarTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Dado({ label, valor }: { label: string; valor: string }) {
  return (
    <View style={styles.dado}>
      <Text style={styles.dadoLabel}>{label}</Text>
      <Text style={styles.dadoValor}>{valor}</Text>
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
    alignItems: "flex-start",
    paddingTop: 56,
    paddingBottom: 18,
    paddingHorizontal: 24,
  },
  ola: {
    color: colors.light,
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  titulo: {
    color: colors.white,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 4,
  },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  centroTexto: {
    color: colors.white,
    fontSize: 14,
    marginTop: 12,
    textAlign: "center",
  },
  lista: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  vazio: {
    alignItems: "center",
    paddingVertical: 40,
  },
  vazioTexto: {
    color: colors.light,
    fontSize: 14,
    marginTop: 10,
    textAlign: "center",
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 20,
    marginBottom: 16,
    ...shadow,
  },
  cardMatriculaLabel: {
    fontSize: 12,
    color: colors.medium,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  cardMatricula: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
    marginTop: 2,
  },
  linhaDados: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 18,
  },
  dado: {
    width: "48%",
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
  },
  dadoLabel: {
    fontSize: 12,
    color: colors.medium,
    marginBottom: 4,
  },
  dadoValor: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  botao: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  botaoDesabilitado: {
    backgroundColor: colors.medium,
  },
  botaoTexto: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 15,
  },
  botaoSecundario: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  botaoSecundarioTexto: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  adicionar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.medium,
    borderStyle: "dashed",
    gap: 8,
  },
  adicionarTexto: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 15,
  },
  modalFundo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 24,
    ...shadow,
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  modalSubtitulo: {
    fontSize: 13,
    color: colors.medium,
    marginTop: 4,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: "#E1E7E3",
    padding: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    fontSize: 15,
    color: colors.ink,
  },
  erroTexto: {
    color: colors.danger,
    fontSize: 13,
    marginTop: 10,
  },
  cancelar: {
    alignItems: "center",
    paddingVertical: 12,
    marginTop: 4,
  },
  cancelarTexto: {
    color: colors.medium,
    fontWeight: "600",
    fontSize: 14,
  },
});
