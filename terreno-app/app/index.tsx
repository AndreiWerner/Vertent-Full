import { useEffect } from "react";
import { router } from "expo-router";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { colors } from "../src/theme/colors";
import { OrganicBackdrop } from "../src/components/OrganicBackdrop";
import {
  carregarSessao,
  login,
  buildTerrenoParams,
  limparSessao,
  salvarSessao,
  linkPedeDemo,
  entrarDemo,
} from "../src/services/auth";

export default function Index() {
  useEffect(() => {
    let cancelado = false;

    // Modo demonstração (versão web): abre direto as propriedades do
    // usuário demo, sem CPF/matrícula. Se falhar, cai no login normal.
    async function abrirDemo() {
      const demo = await entrarDemo();
      if (cancelado) return;
      if (!demo.ok) {
        await limparSessao();
        if (typeof window !== "undefined" && typeof window.alert === "function") {
          window.alert(demo.error);
        }
        router.replace("/login");
        return;
      }
      router.replace({ pathname: "/propriedades", params: { nome: demo.nome } });
    }

    async function iniciar() {
      if (linkPedeDemo()) {
        await abrirDemo();
        return;
      }

      const sessao = await carregarSessao();

      // Sessão de demonstração salva: renova o token demo (expira em
      // 12h) em vez de tentar login com CPF, que ela não tem.
      if (sessao?.demo) {
        await abrirDemo();
        return;
      }

      // Sem sessão salva -- fluxo normal, pede CPF/matrícula.
      if (!sessao) {
        if (!cancelado) router.replace("/login");
        return;
      }

      const resultado = await login(sessao.cpf, sessao.matricula);

      if (cancelado) return;

      if (!resultado.ok) {
        // Acesso desativado ou CPF/matrícula não encontrados mais --
        // sessão salva não serve mais, limpa e pede login de novo.
        // Erro de conexão (status null) não limpa a sessão: pode ser
        // só falta de internet no momento, tenta de novo na próxima.
        if (resultado.status === 401 || resultado.status === 403) {
          await limparSessao();
        }
        router.replace("/login");
        return;
      }

      // O login automático já renova o token a cada abertura do app,
      // então a sessão salva é atualizada aqui também.
      const token = resultado.data.token;
      await salvarSessao(sessao.cpf, sessao.matricula, token);

      if (cancelado) return;

      if (token) {
        router.replace({
          pathname: "/propriedades",
          params: { nome: resultado.data.usuario?.nome ?? "" },
        });
      } else {
        // Backend sem JWT -- comportamento idêntico ao de antes.
        router.replace({
          pathname: "/terreno",
          params: buildTerrenoParams(resultado.data),
        });
      }
    }

    // pequeno delay só para não "piscar" a splash antes de renderizar
    const timer = setTimeout(iniciar, 100);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <View style={styles.screen}>
      <OrganicBackdrop />
      <Text style={styles.brand}>Vertente</Text>
      <ActivityIndicator size="large" color={colors.light} style={{ marginTop: 20 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.dark,
    justifyContent: "center",
    alignItems: "center",
  },
  brand: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: 0.3,
  },
});
