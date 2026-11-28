import { Redirect, Stack } from "expo-router";
import { View } from "react-native";

import { AirInboxLayer } from "@/components/air/AirInboxLayer";

import { useSession } from "@/state/session";
import { colors } from "@/theme/tokens";

/** Pantallas con sesión. Sin sesión (por ejemplo, al cerrarla), se vuelve a la bienvenida. */
export default function AppLayout() {
  const { session } = useSession();
  if (!session) return <Redirect href="/bienvenida" />;
  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="inicio" />
        <Stack.Screen name="novedad" options={{ animation: "fade" }} />
        <Stack.Screen
          name="ingresar/index"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="cambiar"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="enviar/index"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="enviar/[moneda]"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="enviar/wallet"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="enviar/destino"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="enviar/monto"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen name="qr" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen
          name="beli-card"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="air/index"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="air/solicitar"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="air/enviar"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="air/pedido"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="ingresar/[seccion]"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen name="beli" options={{ animation: "slide_from_right" }} />
        <Stack.Screen
          name="cuenta"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen name="plan" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="menu" />
        <Stack.Screen name="finanzas" />
        <Stack.Screen
          name="perfil"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="servicios/pagar"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="servicios/arca"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen name="tarjetas/index" />
        <Stack.Screen
          name="tarjetas/[id]"
          options={{ animation: "slide_from_right" }}
        />
      </Stack>
      {/* Belo Air: los pedidos de otras cuentas llegan en cualquier pantalla. */}
      <AirInboxLayer />
    </View>
  );
}
