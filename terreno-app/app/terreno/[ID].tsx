import { View, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";

export default function Terreno() {
  const { id } = useLocalSearchParams();

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Terreno ID: {id}</Text>
      <Text>Aqui entra o 3D depois</Text>
    </View>
  );
}
