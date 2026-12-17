import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, C, confirm, T, tap } from '@/components/ui';
import { useInvalidate } from '@/lib/queries';
import { useRepo } from '@/lib/session';
import { profileFromAnswers, QUIZ, topCategories } from '@/lib/taste';
import type { TasteProfile } from '@/lib/types';

export default function QuizScreen() {
  const repo = useRepo();
  const invalidate = useInvalidate();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<TasteProfile | null>(null);
  const [saving, setSaving] = useState(false);

  const choose = async (i: number) => {
    tap();
    const next = [...answers.slice(0, step), i];
    setAnswers(next);
    if (step < QUIZ.length - 1) {
      setStep(step + 1);
      return;
    }
    const taste = profileFromAnswers(next);
    setSaving(true);
    try {
      await repo.updateProfile({ taste });
      invalidate('profiles');
      setResult(taste);
    } catch (e) {
      confirm('Could not save your results', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const container = { flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16, paddingHorizontal: 20 };

  if (result) {
    const acts = topCategories(result, [], 'activity', 3);
    const food = topCategories(result, [], 'food', 3);
    return (
      <View style={[container, { gap: 18, justifyContent: 'center' }]}>
        <Text style={{ fontSize: 60, textAlign: 'center' }}>🧭</Text>
        <T v="hero" style={{ textAlign: 'center' }}>
          Your travel taste
        </T>
        <T v="dim" style={{ textAlign: 'center' }}>
          You’re happiest with {acts.map((a) => `${a.emoji} ${a.label.toLowerCase()}`).join(', ')}, and you eat for{' '}
          {food.map((f) => `${f.emoji} ${f.label.toLowerCase()}`).join(', ')}.
        </T>
        <T v="small" style={{ textAlign: 'center' }}>
          Every rating you add from now on fine-tunes this.
        </T>
        <Button title="See my recommendations" onPress={() => router.back()} />
      </View>
    );
  }

  const q = QUIZ[step];
  return (
    <View style={[container, { gap: 18 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => (step ? setStep(step - 1) : router.back())} hitSlop={12}>
          <Text style={{ color: C.dim, fontSize: 22 }}>{step ? '‹' : '✕'}</Text>
        </Pressable>
        <View style={{ flex: 1, height: 6, backgroundColor: C.surface2, borderRadius: 3, overflow: 'hidden' }}>
          <View style={{ width: `${((step + 1) / QUIZ.length) * 100}%`, height: 6, backgroundColor: C.visited }} />
        </View>
        <T v="small">
          {step + 1}/{QUIZ.length}
        </T>
      </View>
      <T v="title" style={{ marginTop: 12 }}>
        {q.title}
      </T>
      <View style={{ gap: 12 }}>
        {q.options.map((o, i) => (
          <Pressable
            key={o.label}
            disabled={saving}
            onPress={() => choose(i)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 18,
              borderRadius: 18,
              backgroundColor: answers[step] === i ? C.surface2 : C.surface,
              borderWidth: 1.5,
              borderColor: answers[step] === i ? C.visited : C.border,
              opacity: pressed ? 0.8 : 1,
            })}>
            <Text style={{ fontSize: 32 }}>{o.emoji}</Text>
            <T style={{ flex: 1, fontWeight: '600', fontSize: 17 }}>{o.label}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
