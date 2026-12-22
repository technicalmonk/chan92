import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { palette, radii, spacing } from "@channel92/ui-tokens";
import { mobileApi } from "@/lib/api";

export default function LibraryScreen() {
  const [status, setStatus] = useState<string>("Upload PDFs, EPUBs, or Markdown notes directly to Neon Object Storage.");
  const [uploading, setUploading] = useState(false);

  const handlePickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "application/epub+zip", "text/plain", "text/markdown"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setUploading(true);
    try {
      const ext = asset.name.split(".").pop()?.toLowerCase();
      const sourceType =
        ext === "epub" ? "epub" : ext === "md" ? "md" : ext === "txt" ? "txt" : "pdf";
      const presigned = await mobileApi.presignSource({
        filename: asset.name,
        contentType: asset.mimeType ?? "application/octet-stream",
        sourceType,
        title: asset.name.replace(/\.[^.]+$/, ""),
      });

      const fileRes = await fetch(asset.uri);
      const blob = await fileRes.blob();
      const uploadRes = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": asset.mimeType ?? "application/octet-stream" },
        body: blob,
      });

      if (!uploadRes.ok) {
        throw new Error(`Storage upload failed (${uploadRes.status})`);
      }
      setStatus(`Uploaded "${presigned.source.title}" to Channel92 Library.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Source Library</Text>
      <Text style={styles.sub}>{status}</Text>
      <Pressable
        style={styles.uploadBtn}
        onPress={() => void handlePickDocument()}
        disabled={uploading}
      >
        <Text style={styles.uploadBtnText}>
          {uploading ? "Uploading to Cloud Storage..." : "+ Pick PDF / EPUB / Note"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg, padding: spacing.lg, gap: spacing.md },
  heading: { color: palette.text, fontSize: 22, fontWeight: "700" },
  sub: { color: palette.textMuted, fontSize: 14, lineHeight: 20 },
  uploadBtn: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  uploadBtnText: { color: palette.text, fontWeight: "700", fontSize: 14 },
});
