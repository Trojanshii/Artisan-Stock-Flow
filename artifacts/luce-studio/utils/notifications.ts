import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function sendLowStockNotification(
  productName: string,
  quantity: number,
  threshold: number
): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "⚠️ 库存不足 Low Stock Alert",
        body: `${productName} — 仅剩 ${quantity} 件 (only ${quantity} left, threshold: ${threshold})`,
        data: { productName, quantity, threshold },
        sound: true,
      },
      trigger: null,
    });
  } catch (e) {
    console.warn("Notification error:", e);
  }
}

export async function sendOutOfStockNotification(
  productName: string
): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🚫 已售罄 Out of Stock",
        body: `${productName} — 库存已清零 (stock is now 0)`,
        data: { productName, quantity: 0 },
        sound: true,
      },
      trigger: null,
    });
  } catch (e) {
    console.warn("Notification error:", e);
  }
}
