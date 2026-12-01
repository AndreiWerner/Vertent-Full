import { View, Text } from "react-native";

export default function TerrenoScreen({ route }) {
  const { cpf, matricula } = route.params;

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>CPF: {cpf}</Text>
      <Text>Matrícula: {matricula}</Text>

      <Text style={{ marginTop: 20 }}>
        Aqui entra o viewer 3D do terreno 🌍
      </Text>
    </View>
  );
}
