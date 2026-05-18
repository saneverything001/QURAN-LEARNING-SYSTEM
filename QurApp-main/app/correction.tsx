import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Volume2, RefreshCw, CircleCheck as CheckCircle, TriangleAlert as AlertTriangle, Info, Pause } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AccuracyBadge } from '@/components/ui/AccuracyBadge';
import { useAudio } from '@/hooks/useAudio';
import { SAMPLE_AYAHS, SURAHS, TAJWID_RULES } from '@/constants/quran';
import { getAyahAudioUrl } from '@/services/aiService';
import { FontSize, Spacing, Colors } from '@/constants/theme';

const MOCK_RESULT = {
  userText: 'الحمد لله رب العالمين',
  correctText: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  accuracy: 87,
  mistakes: [
    { word: 'العالمين', correctWord: 'الْعَالَمِينَ', position: 3, type: 'mispronunciation' },
  ],
  tajwidFeedback: [
    { word: 'الْعَالَمِينَ', position: 3, type: 'elongation', description: 'The alef in الْعَالَمِينَ requires elongation (Madd Tabi\'i) — stretch for 2 counts', severity: 'minor' },
    { word: 'الْحَمْدُ', position: 0, type: 'pronunciation', description: 'Lam in الله requires Tafkhim (heavy pronunciation)', severity: 'minor' },
  ],
};

export default function CorrectionScreen() {
  const { theme, settings } = useApp();
  const router = useRouter();
  const audio = useAudio();
  const statusBarH = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight ?? 0;

  const result = MOCK_RESULT;

  const correctWords = result.correctText.split(' ');
  const userWords = result.userText.split(' ');
  const mistakePositions = new Set(result.mistakes.map(m => m.position));

  useEffect(() => {
    return () => {
      audio.stopAudio();
    };
  }, []);

  function playCorrectRecitation() {
    if (audio.isPlaying) {
      audio.stopAudio();
      return;
    }
    const audioUrl = getAyahAudioUrl(1, 2, settings.reciter);
    audio.playAudio(audioUrl);
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface, paddingTop: statusBarH + 8, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <ChevronLeft size={24} color={theme.text.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text.primary, fontSize: FontSize.xl, fontWeight: '800' }}>Correction Results</Text>
          <Text style={{ color: theme.gold, fontSize: FontSize.xs }}>نتائج التصحيح</Text>
        </View>
        <AccuracyBadge score={result.accuracy} size="sm" />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Score card */}
        <Card style={styles.scoreCard} padding={Spacing.lg}>
          <View style={styles.scoreTop}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text.primary, fontWeight: '700', fontSize: FontSize.xxl }}>
                {result.accuracy >= 90 ? '🌟 Excellent!' : result.accuracy >= 75 ? '👍 Good Work' : '💪 Keep Practicing'}
              </Text>
              <Text style={{ color: theme.text.secondary, fontSize: FontSize.sm, marginTop: 4 }}>
                {result.mistakes.length === 0 ? 'Perfect recitation with no mistakes!' : `${result.mistakes.length} pronunciation issue(s) found`}
              </Text>
            </View>
            <AccuracyBadge score={result.accuracy} size="lg" />
          </View>

          {/* Score bar */}
          <View style={styles.scoreBarBg}>
            <View style={[styles.scoreBarFill, {
              width: `${result.accuracy}%`,
              backgroundColor: result.accuracy >= 85 ? theme.success : result.accuracy >= 70 ? theme.gold : theme.error,
            }]} />
          </View>
        </Card>

        {/* Comparison */}
        <Card style={styles.comparisonCard} padding={Spacing.lg}>
          <Text style={{ color: theme.text.tertiary, fontSize: FontSize.xs, fontWeight: '700', marginBottom: Spacing.md }}>
            YOUR RECITATION vs CORRECT AYAH
          </Text>

          <View style={styles.compRow}>
            <View style={[styles.compBadge, { backgroundColor: theme.error + '18' }]}>
              <Text style={{ color: theme.error, fontSize: FontSize.xs, fontWeight: '700' }}>YOUR RECITATION</Text>
            </View>
            <View style={styles.wordsRow}>
              {userWords.map((w, i) => (
                <Text key={i} style={[
                  styles.wordChip,
                  {
                    backgroundColor: mistakePositions.has(i) ? theme.error + '20' : theme.surfaceSecondary,
                    color: mistakePositions.has(i) ? theme.error : theme.text.primary,
                    borderColor: mistakePositions.has(i) ? theme.error : 'transparent',
                  },
                ]}>{w}</Text>
              ))}
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.compRow}>
            <View style={[styles.compBadge, { backgroundColor: theme.success + '18' }]}>
              <Text style={{ color: theme.success, fontSize: FontSize.xs, fontWeight: '700' }}>CORRECT AYAH</Text>
            </View>
            <View style={styles.wordsRow}>
              {correctWords.map((w, i) => (
                <Text key={i} style={[
                  styles.wordChip,
                  {
                    backgroundColor: mistakePositions.has(i) ? theme.success + '20' : theme.surfaceSecondary,
                    color: mistakePositions.has(i) ? theme.success : theme.text.primary,
                    borderColor: mistakePositions.has(i) ? theme.success : 'transparent',
                  },
                ]}>{w}</Text>
              ))}
            </View>
          </View>

          {/* Full correct text */}
          <View style={[styles.correctBox, { backgroundColor: theme.primaryLight, borderColor: theme.primary }]}>
            <Text style={{ fontSize: 22, color: theme.text.primary, textAlign: 'right', lineHeight: 44 }}>
              {result.correctText}
            </Text>
          </View>
        </Card>

        {/* Mistakes detail */}
        {result.mistakes.length > 0 && (
          <Card style={styles.mistakesCard} padding={Spacing.lg}>
            <View style={styles.cardHeader}>
              <AlertTriangle size={18} color={theme.error} />
              <Text style={{ color: theme.text.primary, fontWeight: '700', fontSize: FontSize.md, marginLeft: 8 }}>
                Mistakes ({result.mistakes.length})
              </Text>
            </View>
            {result.mistakes.map((m, i) => (
              <View key={i} style={[styles.mistakeItem, { borderBottomColor: theme.border, borderBottomWidth: i < result.mistakes.length - 1 ? 1 : 0 }]}>
                <View style={styles.mistakeWords}>
                  <View style={[styles.mistakeChip, { backgroundColor: theme.error + '18' }]}>
                    <Text style={{ color: theme.error, fontSize: 18 }}>{m.word}</Text>
                  </View>
                  <Text style={{ color: theme.text.tertiary, fontSize: FontSize.sm }}>→</Text>
                  <View style={[styles.mistakeChip, { backgroundColor: theme.success + '18' }]}>
                    <Text style={{ color: theme.success, fontSize: 18 }}>{m.correctWord}</Text>
                  </View>
                </View>
                <Text style={{ color: theme.text.secondary, fontSize: FontSize.xs, marginTop: 6, textTransform: 'capitalize' }}>
                  Type: {m.type}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* Tajwid feedback */}
        <Card style={styles.tajwidCard} padding={Spacing.lg}>
          <View style={styles.cardHeader}>
            <Info size={18} color={theme.gold} />
            <Text style={{ color: theme.text.primary, fontWeight: '700', fontSize: FontSize.md, marginLeft: 8 }}>
              Tajwid Feedback
            </Text>
          </View>
          {result.tajwidFeedback.map((t, i) => (
            <View key={i} style={[styles.tajwidItem, { borderLeftColor: theme.gold, backgroundColor: theme.goldLight }]}>
              <View style={styles.tajwidHeader}>
                <Text style={{ color: theme.gold, fontWeight: '700', fontSize: FontSize.sm }}>{t.word}</Text>
                <View style={[styles.severityBadge, { backgroundColor: t.severity === 'minor' ? `${theme.gold}20` : `${theme.error}20` }]}>
                  <Text style={{ color: t.severity === 'minor' ? theme.gold : theme.error, fontSize: FontSize.xs, textTransform: 'capitalize' }}>
                    {t.severity}
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.text.secondary, fontSize: FontSize.sm, marginTop: 4 }}>{t.description}</Text>
            </View>
          ))}
        </Card>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            label={audio.isPlaying ? "Stop Audio" : "Listen to Correct Recitation"}
            onPress={playCorrectRecitation}
            variant="primary"
            fullWidth size="lg"
            icon={audio.isPlaying ? <Pause size={20} color="#fff" /> : <Volume2 size={20} color="#fff" />}
          />
          <Button
            label="Try Again"
            onPress={() => {
              audio.stopAudio();
              router.back();
            }}
            variant="secondary"
            fullWidth size="lg"
            style={{ marginTop: 12 }}
            icon={<RefreshCw size={18} color={theme.text.secondary} />}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  content: { padding: Spacing.lg, paddingBottom: 80, gap: 16 },
  scoreCard: {},
  scoreTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
  scoreBarBg: { height: 8, borderRadius: 4, backgroundColor: '#e5e5e5', overflow: 'hidden' },
  scoreBarFill: { height: '100%', borderRadius: 4 },
  comparisonCard: {},
  compRow: { marginBottom: Spacing.md },
  compBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 10 },
  wordsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' },
  wordChip: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 18, borderWidth: 1.5 },
  divider: { height: 1, marginVertical: 16 },
  correctBox: { borderRadius: 12, padding: Spacing.md, marginTop: Spacing.md, borderWidth: 1.5 },
  mistakesCard: {},
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  mistakeItem: { paddingVertical: 12 },
  mistakeWords: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  mistakeChip: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  tajwidCard: {},
  tajwidItem: { borderLeftWidth: 3, borderRadius: 8, padding: 12, marginBottom: 10 },
  tajwidHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  actions: { marginTop: 4 },
});
