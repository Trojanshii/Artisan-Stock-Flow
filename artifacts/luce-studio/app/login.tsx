import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRole } from "@/context/RoleContext";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setRole, checkLucePassword } = useRole();

  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleShop() {
    setRole("SHOP");
    router.replace("/(tabs)/stock");
  }

  function openLuceModal() {
    setPassword("");
    setError("");
    setShowPassword(false);
    setShowModal(true);
  }

  async function handleLuceSubmit() {
    if (!password) {
      setError("Please enter the password.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 300));
    if (checkLucePassword(password)) {
      setShowModal(false);
      setRole("LUCE");
      router.replace("/(tabs)");
    } else {
      setError("Incorrect password. Try again.");
    }
    setLoading(false);
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <Text style={styles.logo}>LUCE</Text>
        <Text style={styles.subtitle}>STUDIO</Text>
        <View style={styles.divider} />
        <Text style={styles.tagline}>Select your access level</Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.shopBtn} onPress={handleShop} activeOpacity={0.8}>
          <Feather name="shopping-bag" size={22} color="#C47A2B" style={styles.btnIcon} />
          <Text style={styles.shopBtnText}>SHOP</Text>
          <Text style={styles.btnSub}>Store worker access</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.luceBtn} onPress={openLuceModal} activeOpacity={0.8}>
          <Feather name="lock" size={22} color="#FAF5EE" style={styles.btnIcon} />
          <Text style={styles.luceBtnText}>LUCE 🔒</Text>
          <Text style={styles.luceBtnSub}>Owner access</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowModal(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Feather name="lock" size={20} color="#C47A2B" />
              <Text style={styles.modalTitle}>Owner Access</Text>
            </View>
            <Text style={styles.modalDesc}>Enter the Luce password to continue.</Text>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#8A8078"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(v) => { setPassword(v); setError(""); }}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleLuceSubmit}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword((v) => !v)}
              >
                <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="#8A8078" />
              </TouchableOpacity>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, loading && styles.confirmBtnDisabled]}
                onPress={handleLuceSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FAF5EE" />
                ) : (
                  <Text style={styles.confirmText}>Enter</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF5EE",
    justifyContent: "space-between",
    paddingHorizontal: 32,
  },
  header: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  logo: {
    fontSize: 64,
    fontFamily: "Inter_700Bold",
    color: "#0F0D0B",
    letterSpacing: 16,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#C47A2B",
    letterSpacing: 10,
  },
  divider: {
    width: 40,
    height: 1,
    backgroundColor: "#D4C4A0",
    marginVertical: 20,
  },
  tagline: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#8A8078",
    letterSpacing: 1,
  },
  buttons: {
    gap: 14,
    marginBottom: 48,
  },
  shopBtn: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#C47A2B",
    borderRadius: 16,
    paddingVertical: 22,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  btnIcon: {
    width: 24,
  },
  shopBtnText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#C47A2B",
    flex: 1,
    letterSpacing: 4,
  },
  btnSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#8A8078",
  },
  luceBtn: {
    backgroundColor: "#0F0D0B",
    borderRadius: 16,
    paddingVertical: 22,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    shadowColor: "#0F0D0B",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 8,
  },
  luceBtnText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#FAF5EE",
    flex: 1,
    letterSpacing: 4,
  },
  luceBtnSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#FAF5EE80",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 28,
    width: "100%",
    maxWidth: 400,
    borderWidth: 1,
    borderColor: "#D4C4A0",
    gap: 16,
    zIndex: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#0F0D0B",
  },
  modalDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#6B5E52",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0EBE3",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D4C4A0",
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    height: 52,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "#0F0D0B",
  },
  eyeBtn: {
    padding: 8,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#E05A4E",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#F0EBE3",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D4C4A0",
  },
  cancelText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#6B5E52",
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#C47A2B",
    alignItems: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.6,
  },
  confirmText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#FAF5EE",
  },
});
