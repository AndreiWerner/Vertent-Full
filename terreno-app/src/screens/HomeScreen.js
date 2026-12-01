import { View, Text, Button } from "react-native";

export default function HomeScreen({ navigation, route }) {
  return (
    <View style={{ padding: 20 }}>
      <Text>Bem-vindo!</Text>

      <Button
        title="Ver meu terreno"
        onPress={() => navigation.navigate("Terreno")}
      />
    </View>
  );
}
