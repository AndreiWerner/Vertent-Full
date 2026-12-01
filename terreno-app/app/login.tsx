import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";

import { useRouter } from "expo-router";
import { useState } from "react";
import { colors, shadow, radius } from "../src/theme/colors";
import { OrganicBackdrop } from "../src/components/OrganicBackdrop";
import {
  login,
  buildTerrenoParams,
  salvarSessao,
  entrarDemo,
  DEMO_CPF,
  DEMO_MATRICULA,
} from "../src/services/auth";

export default function Login() {
  const router = useRouter();

  const [cpf, setCpf] = useState("");
  const [matricula, setMatricula] = useState("");
  const [loading, setLoading] = useState(false);
  const [cpfFocado, setCpfFocado] = useState(false);
  const [matriculaFocada, setMatriculaFocada] = useState(false);

  // Modo demonstração -- só aparece na versão web (link público da
  // entrega). No celular a tela de login fica exatamente como antes.
  async function handleDemo() {
    if (loading) return;
    setLoading(true);
    const resultado = await entrarDemo();
    setLoading(false);
    if (!resultado.ok) {
      alert(resultado.error);
      return;
    }
    router.replace({ pathname: "/propriedades", params: { nome: resultado.nome } });
  }

  async function handleLogin() {
    // impede spam
    if (loading) return;

    if (!cpf || !matricula) {
      alert("Informe CPF e matrícula");
      return;
    }

    setLoading(true);

    const resultado = await login(cpf, matricula);

    if (!resultado.ok) {
      alert(resultado.error);
      setLoading(false);
      return;
    }

    // Login salvo -- próxima vez que o app abrir, entra direto sem
    // pedir CPF/matrícula de novo (ver app/index.tsx). O token do
    // Backend vai junto: é ele que identifica o usuário nas consultas
    // de propriedades.
    const token = resultado.data.token;
    await salvarSessao(cpf, matricula, token);

    if (token) {
      // Fluxo novo: escolher entre as propriedades do usuário.
      router.replace({ pathname: "/propriedades", params: { nome: resultado.data.usuario?.nome ?? "" } });
    } else {
      // Backend que ainda não devolve JWT -- segue exatamente como
      // antes, abrindo direto a única propriedade do login.
      router.replace({
        pathname: "/terreno",
        params: buildTerrenoParams(resultado.data),
      });
    }

    setLoading(false);
  }

  return (
    <View style={styles.screen}>
      <OrganicBackdrop />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.brand}>Vertente</Text>
          <Text style={styles.brandSub}>Analúcia Topografia</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Acessar terreno</Text>
            <Text style={styles.cardSubtitle}>
              Informe seu CPF e a matrícula do terreno
            </Text>

            <Text style={styles.label}>CPF</Text>
            <TextInput
              placeholder="Somente números"
              placeholderTextColor="#9CA8A2"
              value={cpf}
              onChangeText={setCpf}
              keyboardType="numeric"
              editable={!loading}
              onFocus={() => setCpfFocado(true)}
              onBlur={() => setCpfFocado(false)}
              style={[styles.input, cpfFocado && styles.inputFocado]}
            />

            <Text style={styles.label}>Matrícula do terreno</Text>
            <TextInput
              placeholder="Ex: 00123"
              placeholderTextColor="#9CA8A2"
              value={matricula}
              onChangeText={setMatricula}
              editable={!loading}
              onFocus={() => setMatriculaFocada(true)}
              onBlur={() => setMatriculaFocada(false)}
              style={[styles.input, matriculaFocada && styles.inputFocado]}
            />

            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
              style={[styles.button, loading && styles.buttonDisabled]}
            >
              {loading && (
                <ActivityIndicator
                  size="small"
                  color="#fff"
                  style={{ marginRight: 10 }}
                />
              )}
              <Text style={styles.buttonText}>
                {loading ? "Carregando..." : "Entrar"}
              </Text>
            </TouchableOpacity>

            {Platform.OS === "web" && (
              <TouchableOpacity
                onPress={handleDemo}
                disabled={loading}
                activeOpacity={0.85}
                style={styles.botaoDemo}
              >
                <Text style={styles.botaoDemoTexto}>Ver demonstração sem login</Text>
              </TouchableOpacity>
            )}

            {Platform.OS === "web" && (
              <Text style={styles.acessoDemo}>
                Acesso de demonstração — CPF: {DEMO_CPF} · Matrícula: {DEMO_MATRICULA}
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.dark,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  brand: {
    fontSize: 30,
    fontWeight: "700",
    color: colors.white,
    textAlign: "center",
    letterSpacing: 0.3,
  },
  brandSub: {
    fontSize: 13,
    color: colors.light,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 28,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 24,
    ...shadow,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
  },
  cardSubtitle: {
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
    marginBottom: 16,
    padding: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    fontSize: 15,
    color: colors.ink,
  },
  inputFocado: {
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    alignItems: "center",
    borderRadius: radius.sm,
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: colors.medium,
  },
  buttonText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 16,
  },
  botaoDemo: {
    marginTop: 12,
    padding: 14,
    alignItems: "center",
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  botaoDemoTexto: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 15,
  },
  acessoDemo: {
    marginTop: 10,
    fontSize: 12,
    color: colors.medium,
    textAlign: "center",
  },
});
