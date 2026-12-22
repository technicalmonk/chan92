import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ALL_CONTENT_FORMATS, type ContentFormat } from "@channel92/shared";
import { formatTheme, palette, radii, spacing } from "@channel92/ui-tokens";
import { mobileApi } from "@/lib/api";

export default function ChannelsScreen() {
  const [name, setName] = useState("");
  const [interestsRaw, setInterestsRaw] = useState("");
  const [formats, setFormats] = useState<ContentFormat[]>(ALL_CONTENT_FORMATS);
  const [status, setStatus] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const toggleFormat = (fmt: ContentFormat) => {
    setFormats((prev) =>
      prev.includes(fmt)
        ? prev.length > 1
          ? prev.filter((f) => f !== fmt)
          : prev
        : [...prev, fmt]
    );
  };

  const handleCreate = async () => {
    const interests = interestsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name.trim() || interests.length === 0) {
      setStatus("Enter a channel name and at least one interest.");
      return;
    }
    setCreating(true);
    setStatus(null);
    try {
      const res = await mobileApi.createChannel({
        name: name.trim(),
        interests,
        enabledFormats: formats,
      });
      setName("");
      setInterestsRaw("");
      setStatus(
        `Created CH ${String(res.channel.channelNumber).padStart(2, "0")}: ${res.channel.name}`
      );
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Failed to create channel.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Create a New Channel</Text>
      <Text style={styles.sub}>
        Combine any interests, vibes, or uploaded books into an endless dial of simulated feeds.
      </Text>

      <Text style={styles.label}>Channel Name</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="e.g. Late-90s Cyberpunk & Gibson"
        placeholderTextColor={palette.textSubtle}
        style={styles.input}
      />

      <Text style={styles.label}>Interests (comma-separated)</Text>
      <TextInput
        value={interestsRaw}
        onChangeText={setInterestsRaw}
        placeholder="Neuromancer, cassette futurism, CRT aesthetics, Akira"
        placeholderTextColor={palette.textSubtle}
        style={[styles.input, styles.multiline]}
        multiline
      />

      <Text style={styles.label}>Active Formats</Text>
      <View style={styles.formatRow}>
        {ALL_CONTENT_FORMATS.map((fmt) => {
          const active = formats.includes(fmt);
          const theme = formatTheme[fmt];
          return (
            <Pressable
              key={fmt}
              onPress={() => toggleFormat(fmt)}
              style={[
                styles.formatChip,
                active && {
                  backgroundColor: theme.bgTint,
                  borderColor: theme.accent,
                },
              ]}
            >
              <Text style={[styles.formatChipText, active && { color: theme.accent }]}>
                {theme.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={styles.createBtn}
        onPress={() => void handleCreate()}
        disabled={creating}
      >
        <Text style={styles.createBtnText}>
          {creating ? "Spinning Up Channel..." : "Launch Channel"}
        </Text>
      </Pressable>

      {status && <Text style={styles.status}>{status}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  heading: { color: palette.text, fontSize: 22, fontWeight: "700" },
  sub: { color: palette.textMuted, fontSize: 14, lineHeight: 20 },
  label: { color: palette.text, fontSize: 13, fontWeight: "600", marginTop: spacing.sm },
  input: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: palette.text,
    fontSize: 14,
  },
  multiline: { minHeight: 84, textAlignVertical: "top" },
  formatRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  formatChip: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  formatChipText: { color: palette.textMuted, fontWeight: "600", fontSize: 13 },
  createBtn: {
    marginTop: spacing.md,
    backgroundColor: palette.accentStrong,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  createBtnText: { color: palette.bg, fontWeight: "700", fontSize: 15 },
  status: { color: palette.textMuted, fontSize: 13 },
});
