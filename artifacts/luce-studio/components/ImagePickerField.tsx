import { Feather } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as ExpoImagePicker from "expo-image-picker";
import React from "react";
import {
  Alert,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";

interface ImagePickerFieldProps {
  value: string;
  onChange: (uri: string) => void;
  label?: string;
}

async function toBase64(sourceUri: string): Promise<string> {
  if (Platform.OS === "web") {
    try {
      const response = await fetch(sourceUri);
      const blob = await response.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch {
      return sourceUri;
    }
  }
  try {
    const b64 = await FileSystem.readAsStringAsync(sourceUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return sourceUri;
  }
}

export default function ImagePickerField({
  value,
  onChange,
  label,
}: ImagePickerFieldProps) {
  const colors = useColors();
  const { t, lang } = useLang();

  const pickFromLibrary = async () => {
    const { status } = await ExpoImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        lang === "zh" ? "需要权限" : "Permission Required",
        lang === "zh" ? "请允许访问相册" : "Please allow access to your photo library"
      );
      return;
    }
    const result = await ExpoImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      const b64 = await toBase64(result.assets[0].uri);
      onChange(b64);
    }
  };

  const pickFromCamera = async () => {
    const { status } = await ExpoImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        lang === "zh" ? "需要权限" : "Permission Required",
        lang === "zh" ? "请允许访问相机" : "Please allow camera access"
      );
      return;
    }
    const result = await ExpoImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      const b64 = await toBase64(result.assets[0].uri);
      onChange(b64);
    }
  };

  const showOptions = () => {
    if (Platform.OS === "web") {
      pickFromLibrary();
      return;
    }
    Alert.alert(
      lang === "zh" ? "选择图片" : "Select Image",
      "",
      [
        { text: lang === "zh" ? "相册" : "Photo Library", onPress: pickFromLibrary },
        { text: lang === "zh" ? "拍照" : "Take Photo", onPress: pickFromCamera },
        { text: lang === "zh" ? "取消" : "Cancel", style: "cancel" },
      ]
    );
  };

  const removeImage = () => onChange("");

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
      )}
      {value ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: value }}
            style={[styles.image, { borderColor: colors.border }]}
            resizeMode="cover"
          />
          <View style={styles.imageActions}>
            <TouchableOpacity
              style={[styles.imageBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={showOptions}
            >
              <Feather name="edit-2" size={15} color={colors.primary} />
              <Text style={[styles.imageBtnText, { color: colors.primary }]}>
                {lang === "zh" ? "更换" : "Change"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.imageBtn, { backgroundColor: "#FCE8E6", borderColor: "#F5C6C2" }]}
              onPress={removeImage}
            >
              <Feather name="trash-2" size={15} color={colors.destructive} />
              <Text style={[styles.imageBtnText, { color: colors.destructive }]}>
                {lang === "zh" ? "删除" : "Remove"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.placeholder, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={showOptions}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.muted }]}>
            <Feather name="camera" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>
            {lang === "zh" ? "添加商品图片" : "Add Product Photo"}
          </Text>
          <Text style={[styles.placeholderSub, { color: colors.mutedForeground }]}>
            {lang === "zh" ? "点击从相册或拍照选择" : "Tap to pick from library or camera"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium" },
  placeholder: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
    paddingVertical: 32,
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  placeholderSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  imageContainer: { gap: 10 },
  image: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    borderWidth: 1,
  },
  imageActions: { flexDirection: "row", gap: 10 },
  imageBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  imageBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
