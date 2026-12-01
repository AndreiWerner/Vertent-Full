import { View, StyleSheet } from "react-native";
import { colors } from "../theme/colors";

// Mesma ideia das "curvas de nível" do painel admin, só que aqui
// feita só com Views e opacidade (sem react-native-svg), pra não
// depender de nenhuma lib nativa nova nem exigir rebuild do app.
export function OrganicBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.blob, styles.blobOne]} />
      <View style={[styles.blob, styles.blobTwo]} />
      <View style={[styles.blob, styles.blobThree]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: "absolute",
    borderRadius: 999,
  },
  blobOne: {
    width: 260,
    height: 260,
    backgroundColor: colors.light,
    opacity: 0.14,
    top: -80,
    right: -60,
  },
  blobTwo: {
    width: 200,
    height: 200,
    backgroundColor: colors.medium,
    opacity: 0.18,
    bottom: -50,
    left: -70,
  },
  blobThree: {
    width: 140,
    height: 140,
    backgroundColor: colors.light,
    opacity: 0.1,
    bottom: 120,
    right: -40,
  },
});
