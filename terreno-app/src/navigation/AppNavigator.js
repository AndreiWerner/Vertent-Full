import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../screens/LoginScreen";
import TerrenoScreen from "../screens/TerrenoScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: "Acesso ao Terreno" }}
      />
      <Stack.Screen
        name="Terreno"
        component={TerrenoScreen}
        options={{ title: "Visualização do Terreno" }}
      />
    </Stack.Navigator>
  );
}
