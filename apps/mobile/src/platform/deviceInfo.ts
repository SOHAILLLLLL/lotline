import * as Application from "expo-application";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

export type DevicePlatform = "ios" | "android" | "other";

export function devicePlatform(): DevicePlatform {
  return Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : "other";
}

export function defaultDeviceLabel(): string {
  return Device.deviceName ?? Device.modelName ?? "Dock phone";
}

export function appVersion(): string {
  return Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? "0.0.0";
}

export function apiBaseUrl(): string {
  // Must stay a literal `process.env.EXPO_PUBLIC_…` access: Expo inlines it at build time.
  const fromEnv: unknown = process.env.EXPO_PUBLIC_API_URL;
  if (typeof fromEnv === "string" && fromEnv !== "") return fromEnv;
  const extra: unknown = Constants.expoConfig?.extra;
  if (typeof extra === "object" && extra !== null && "apiBaseUrl" in extra) {
    const { apiBaseUrl: configured } = extra;
    if (typeof configured === "string") return configured;
  }
  return "http://localhost:8000";
}
