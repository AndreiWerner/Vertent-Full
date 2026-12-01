import { View, Text, TextInput, Button } from "react-native";
import { useState } from "react";

export default function LoginScreen({ navigation }) {
  const [cpf, setCpf] = useState("");
  const [matricula, setMatricula] = useState("");

  function acessarTerreno() {
    if (!cpf || !matricula) return;
    navigation.navigate("Terreno", { cpf, matricula });
  }

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: "center" }}>
      <Text>CPF</Text>
      <TextInput
        value={cpf}
        onChangeText={setCpf}
        keyboardType="numeric"
        style={{ borderWidth: 1, marginBottom: 10, padding: 8 }}
      />

      <Text>Matrícula do Terreno</Text>
      <TextInput
        value={matricula}
        onChangeText={setMatricula}
        style={{ borderWidth: 1, marginBottom: 20, padding: 8 }}
      />

      <Button title="Acessar Terreno" onPress={acessarTerreno} />
    </View>
  );
}
