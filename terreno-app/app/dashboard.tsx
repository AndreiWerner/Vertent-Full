import { View, Text, Button } from "react-native";
import { useRouter } from "expo-router";

export default function Dashboard() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Meus Terrenos</Text>

      <Button
        title="Abrir Terreno"
        onPress={() => router.push("/terreno/123")}
      />
    </View>
  );
}
