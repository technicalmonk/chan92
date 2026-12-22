import React, { type ComponentRef, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatTheme, palette, radii, spacing } from "@channel92/ui-tokens";
import { signInWithEmail, signUpWithEmail } from "@/lib/auth";

type AuthMode = "signin" | "signup";

export interface MobileAuthGateProps {
  onAuthenticated: () => void;
}

export function MobileAuthGate({ onAuthenticated }: MobileAuthGateProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode || submitting) return;
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(name, email, password);
      }
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please check your credentials and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.masthead}>
            <View style={styles.signalBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.signalBadgeText}>CHANNEL 92 · BROADCAST AUTH</Text>
            </View>

            <Text style={styles.brandTitle}>Tune into your private internet.</Text>
            <Text style={styles.brandSubtitle}>
              Sign in to sync your custom channels, source library, and saved threads across
              devices.
            </Text>

            <View style={styles.formatStrip}>
              {(["reddit", "chan", "tweet", "blog"] as const).map((fmt) => (
                <View
                  key={fmt}
                  style={[
                    styles.formatChip,
                    {
                      backgroundColor: formatTheme[fmt].bgTint,
                      borderColor: formatTheme[fmt].borderTint,
                    },
                  ]}
                >
                  <Text style={[styles.formatChipText, { color: formatTheme[fmt].accent }]}>
                    {formatTheme[fmt].label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.modeToggle} accessibilityRole="tablist">
              <Pressable
                onPress={() => switchMode("signin")}
                style={[styles.modeTab, mode === "signin" && styles.modeTabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "signin" }}
              >
                <Text
                  style={[styles.modeTabText, mode === "signin" && styles.modeTabTextActive]}
                >
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                onPress={() => switchMode("signup")}
                style={[styles.modeTab, mode === "signup" && styles.modeTabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "signup" }}
              >
                <Text
                  style={[styles.modeTabText, mode === "signup" && styles.modeTabTextActive]}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorTitle}>Signal Interrupted</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.formFields}>
              {mode === "signup" ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>DISPLAY NAME</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Alex Mercer"
                    placeholderTextColor={palette.textSubtle}
                    autoCapitalize="words"
                    autoCorrect={false}
                    textContentType="name"
                    returnKeyType="next"
                    editable={!submitting}
                    onSubmitEditing={() => emailRef.current?.focus()}
                  />
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>EMAIL ADDRESS</Text>
                <TextInput
                  ref={emailRef}
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@domain.com"
                  placeholderTextColor={palette.textSubtle}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  returnKeyType="next"
                  editable={!submitting}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>PASSWORD</Text>
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                    disabled={submitting}
                  >
                    <Text style={styles.toggleSecretText}>
                      {showPassword ? "Hide" : "Show"}
                    </Text>
                  </Pressable>
                </View>
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={mode === "signup" ? "Minimum 8 characters" : "Enter your password"}
                  placeholderTextColor={palette.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType={mode === "signin" ? "password" : "newPassword"}
                  returnKeyType="done"
                  editable={!submitting}
                  onSubmitEditing={() => void handleSubmit()}
                />
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                submitting && styles.submitBtnDisabled,
                pressed && !submitting && styles.submitBtnPressed,
              ]}
              onPress={() => void handleSubmit()}
              disabled={submitting}
              accessibilityRole="button"
            >
              {submitting ? (
                <View style={styles.submitLoadingRow}>
                  <ActivityIndicator size="small" color={palette.bg} />
                  <Text style={styles.submitBtnText}>
                    {mode === "signin" ? "Signing In..." : "Creating Account..."}
                  </Text>
                </View>
              ) : (
                <Text style={styles.submitBtnText}>
                  {mode === "signin" ? "Sign In to Channel92" : "Create Account"}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => switchMode(mode === "signin" ? "signup" : "signin")}
              disabled={submitting}
              hitSlop={8}
            >
              <Text style={styles.footerSwitchText}>
                {mode === "signin"
                  ? "New to Channel92? Create an account"
                  : "Already have a signal? Sign in"}
              </Text>
            </Pressable>
            <Text style={styles.footerCaption}>
              Authenticated via Neon Auth · Encrypted in device secure storage
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.xl,
  },
  masthead: {
    gap: spacing.md,
  },
  signalBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: palette.success,
  },
  signalBadgeText: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  brandTitle: {
    color: palette.text,
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  formatStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  formatChip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  formatChipText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  modeTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  modeTabActive: {
    backgroundColor: palette.accentStrong,
  },
  modeTabText: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  modeTabTextActive: {
    color: palette.bg,
  },
  errorBanner: {
    backgroundColor: "rgba(244, 63, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.4)",
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  errorTitle: {
    color: palette.danger,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  errorText: {
    color: palette.text,
    fontSize: 13,
    lineHeight: 19,
  },
  formFields: {
    gap: spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.9,
  },
  toggleSecretText: {
    color: palette.accent,
    fontSize: 12,
    fontWeight: "600",
  },
  input: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    color: palette.text,
    fontSize: 15,
  },
  submitBtn: {
    backgroundColor: palette.accentStrong,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitBtnDisabled: {
    opacity: 0.65,
  },
  submitLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  submitBtnText: {
    color: palette.bg,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: "center",
    gap: spacing.sm,
  },
  footerSwitchText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: "600",
  },
  footerCaption: {
    color: palette.textSubtle,
    fontSize: 11,
    textAlign: "center",
  },
});
