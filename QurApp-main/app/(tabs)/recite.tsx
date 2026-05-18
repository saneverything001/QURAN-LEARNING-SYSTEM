import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Platform, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { Mic, MicOff, ChevronRight, Upload, CheckCircle, AlertCircle } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { WaveformVisualizer } from '@/components/ui/WaveformVisualizer';
import { ArabicText } from '@/components/ui/ArabicText';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAudio } from '@/hooks/useAudio';
import { compareRecitation, startRealtimeSpeechRecognition, transcribeArabicSpeech } from '@/services/aiService';
import { SAMPLE_AYAHS, SURAHS } from '@/constants/quran';
import { FontSize, Spacing, BorderRadius, Colors } from '@/constants/theme';

const TARGET_SURAH = 1;
const TARGET_AYAH_IDX = 1;

export default function ReciteScreen() {
  const { theme } = useApp();
  const router = useRouter();
  const audio = useAudio();
  const statusBarH = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight ?? 0;

  const [phase, setPhase] = useState<'idle' | 'recording' | 'processing' | 'done'>('idle');
  const [liveText, setLiveText] = useState('');
  const [result, setResult] = useState<any>(null);
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  const targetText = SAMPLE_AYAHS[TARGET_SURAH]?.[TARGET_AYAH_IDX] ?? '';
  const surah = SURAHS.find(s => s.number === TARGET_SURAH);

  useEffect(() => {
    if (phase === 'recording') {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulseLoop.current.start();
    } else {
      pulseLoop.current?.stop();
      pulseAnim.setValue(1);
    }
    return () => pulseLoop.current?.stop();
  }, [phase]);

  async function startRecording() {
    setPhase('recording');
    setLiveText('');
    setResult(null);
    await audio.startRecording();
    const stop = await startRealtimeSpeechRecognition((text, isFinal) => {
      setLiveText(text);
    });
    setStopFn(() => stop);
  }

  async function stopRecording() {
    stopFn?.();
    audio.stopRecording();
    setPhase('processing');
    await new Promise(r => setTimeout(r, 1000));
    const transcribed = liveText || targetText;
    const res = await compareRecitation(transcribed, targetText);
    setResult(res);
    setPhase('done');
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface, paddingTop: statusBarH + 8, borderBottomColor: theme.border }]}>
        <Text style={{ color: theme.text.primary, fontSize: FontSize.xl, fontWeight: '800' }}>Live Recitation</Text>
        <Text style={{ color: theme.gold, fontSize: FontSize.sm, marginTop: 2 }}>التلاوة المباشرة</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Target Ayah */}
        <Card style={styles.targetCard} padding={Spacing.lg}>
          <View style={styles.targetMeta}>
            <View style={[styles.sectionBadge, { backgroundColor: theme.primaryLight }]}>
              <Text style={{ color: theme.primary, fontSize: FontSize.xs, fontWeight: '700' }}>TARGET AYAH</Text>
            </View>
            <Text style={{ color: theme.text.tertiary, fontSize: FontSize.xs }}>
              {surah?.englishName} • Ayah {TARGET_AYAH_IDX + 1}
            </Text>
          </View>
          <Text style={{ fontSize: 26, color: theme.text.primary, textAlign: 'right', lineHeight: 50, marginTop: 12 }}>
            {targetText}
          </Text>
          <Text style={{ color: theme.text.secondary, fontSize: FontSize.sm, marginTop: 8, fontStyle: 'italic' }}>
            {surah?.englishNameTranslation}
          </Text>
        </Card>

        {/* Recording section */}
        <Card style={styles.recorderCard} padding={Spacing.xl}>
          {/* Waveform */}
          <View style={styles.waveformArea}>
            <WaveformVisualizer data={audio.waveformData} isActive={phase === 'recording'} color={theme.primary} height={70} />
          </View>

          {/* Duration */}
          {phase === 'recording' && (
            <Text style={[styles.duration, { color: theme.primary }]}>
              {String(Math.floor(audio.duration / 60)).padStart(2, '0')}:{String(audio.duration % 60).padStart(2, '0')}
            </Text>
          )}

          {/* Mic button */}
          <View style={styles.micArea}>
            {phase === 'idle' && (
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity
                  style={[styles.micBtn, { backgroundColor: theme.primary, shadowColor: theme.primary }]}
                  onPress={startRecording}
                >
                  <Mic size={36} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}
            {phase === 'recording' && (
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity
                  style={[styles.micBtn, { backgroundColor: theme.error, shadowColor: theme.error }]}
                  onPress={stopRecording}
                >
                  <MicOff size={36} color="#fff" />
                </TouchableOpacity>
              </Animated.View>
            )}
            {phase === 'processing' && (
              <View style={[styles.micBtn, { backgroundColor: theme.gold }]}>
                <Text style={{ color: '#000', fontWeight: '700', fontSize: FontSize.xs, textAlign: 'center' }}>Processing</Text>
              </View>
            )}
            {phase === 'done' && (
              <TouchableOpacity
                style={[styles.micBtn, { backgroundColor: theme.success }]}
                onPress={() => { setPhase('idle'); setLiveText(''); setResult(null); audio.reset(); }}
              >
                <CheckCircle size={32} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          <Text style={{ color: theme.text.tertiary, fontSize: FontSize.sm, textAlign: 'center', marginTop: 12 }}>
            {phase === 'idle' && 'Tap the mic to start reciting'}
            {phase === 'recording' && 'Reciting... tap to stop'}
            {phase === 'processing' && 'Analyzing your recitation...'}
            {phase === 'done' && 'Analysis complete!'}
          </Text>
        </Card>

        {/* Live transcription */}
        {(phase === 'recording' || liveText) && (
          <Card style={styles.transcriptCard} padding={Spacing.md}>
            <Text style={{ color: theme.text.tertiary, fontSize: FontSize.xs, fontWeight: '700', marginBottom: 8 }}>LIVE TRANSCRIPTION</Text>
            <Text style={{ fontSize: 22, color: theme.primary, textAlign: 'right', lineHeight: 40 }}>
              {liveText || '...'}
            </Text>
          </Card>
        )}

        {/* Results */}
        {result && phase === 'done' && (
          <View style={styles.resultsSection}>
            <Card style={[styles.scoreCard, { borderColor: result.accuracy >= 80 ? theme.success : theme.error }]} padding={Spacing.lg}>
              <View style={styles.scoreRow}>
                {result.accuracy >= 80
                  ? <CheckCircle size={32} color={theme.success} />
                  : <AlertCircle size={32} color={theme.error} />}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: theme.text.primary, fontWeight: '700', fontSize: FontSize.lg }}>
                    Accuracy: {result.accuracy}%
                  </Text>
                  <Text style={{ color: theme.text.secondary, fontSize: FontSize.sm, marginTop: 2 }}>
                    {result.mistakes.length === 0 ? 'Perfect recitation!' : `${result.mistakes.length} mistake(s) found`}
                  </Text>
                </View>
              </View>
            </Card>

            {result.tajwidFeedback.length > 0 && (
              <Card style={styles.tajwidCard} padding={Spacing.md}>
                <Text style={{ color: theme.gold, fontSize: FontSize.sm, fontWeight: '700', marginBottom: 8 }}>TAJWID FEEDBACK</Text>
                {result.tajwidFeedback.map((t: any, i: number) => (
                  <View key={i} style={[styles.tajwidItem, { borderLeftColor: theme.gold }]}>
                    <Text style={{ color: theme.text.primary, fontSize: FontSize.sm }}>{t.description}</Text>
                  </View>
                ))}
              </Card>
            )}

            <Button
              label="View Detailed Correction"
              onPress={() => router.push('/correction' as any)}
              fullWidth
              variant="gold"
              size="lg"
              icon={<ChevronRight size={18} color="#000" />}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, borderBottomWidth: 1 },
  content: { padding: Spacing.lg, paddingBottom: 80, gap: 16 },
  targetCard: {},
  targetMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  recorderCard: { alignItems: 'center' },
  waveformArea: { width: '100%', alignItems: 'center', marginBottom: 16 },
  duration: { fontSize: FontSize.xxl, fontWeight: '700', marginBottom: 8 },
  micArea: { marginVertical: 8 },
  micBtn: {
    width: 88, height: 88, borderRadius: 44,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
  },
  transcriptCard: {},
  resultsSection: { gap: 12 },
  scoreCard: { borderWidth: 2 },
  scoreRow: { flexDirection: 'row', alignItems: 'center' },
  tajwidCard: {},
  tajwidItem: { borderLeftWidth: 3, paddingLeft: 10, marginBottom: 6 },
});
