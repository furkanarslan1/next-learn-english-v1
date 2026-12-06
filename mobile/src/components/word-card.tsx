// The study card of a word. Words with rich details show meanings, pronunciation,
// when to use it, examples and usage notes; older words show their basic fields.

import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/icons";
import { Badge, Card, T } from "@/components/ui";
import type { DeckWord } from "@/lib/content";
import { speak } from "@/lib/speech";
import { radius, space, useColors } from "@/lib/theme";

const PART_OF_SPEECH_TR: Record<string, string> = {
  noun: "isim",
  verb: "fiil",
  adjective: "sıfat",
  adverb: "zarf",
  "noun/verb": "isim/fiil",
  preposition: "edat",
  conjunction: "bağlaç",
  phrase: "kalıp",
  "phrasal verb": "deyimsel fiil",
};


export function WordCard({ word, known }: { word: DeckWord; known: boolean }) {
  const c = useColors();
  const d = word.details;
  const pos = word.part_of_speech ? (PART_OF_SPEECH_TR[word.part_of_speech] ?? word.part_of_speech) : null;

  return (
    <Card style={{ padding: space.xl, gap: space.xl }}>
      {/* Head: level, word, pronunciation, main meaning */}
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
          {d?.level_label ? <Badge tone="primary">{d.level_label}</Badge> : null}
          {pos ? (
            <T size={13} tone="muted" style={{ fontStyle: "italic" }}>
              {pos}
            </T>
          ) : null}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T
              size={38}
              weight="800"
              style={[
                { letterSpacing: -1, lineHeight: 46, alignSelf: "flex-start", borderRadius: 6, overflow: "hidden" },
                known && { backgroundColor: c.marker, color: c.markerForeground, paddingHorizontal: 6 },
              ]}
            >
              {word.english}
            </T>
            {d?.ipa ? (
              <T size={15} tone="muted">
                {d.ipa}
              </T>
            ) : null}
          </View>
          <Pressable
            onPress={() => speak(word.english)}
            accessibilityRole="button"
            accessibilityLabel={`${word.english} telaffuzunu dinle`}
            hitSlop={8}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.primarySoft,
              transform: [{ scale: pressed ? 0.92 : 1 }],
            })}
          >
            <Icon name="speaker" size={24} color={c.primary} strokeWidth={2} />
          </Pressable>
        </View>

        <T size={20} weight="700" tone="primary">
          {word.turkish}
        </T>
      </View>

      {d ? (
        <>
          {d.meanings.length > 1 && (
            <Section title="Anlamları">
              {d.meanings.map((m, i) => (
                <View key={m} style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      backgroundColor: c.muted,
                      alignItems: "center",
                      justifyContent: "center",
                      marginTop: 1,
                    }}
                  >
                    <T size={12} weight="700" tone="muted">
                      {i + 1}
                    </T>
                  </View>
                  <T style={{ flex: 1 }}>{m}</T>
                </View>
              ))}
            </Section>
          )}

          {d.when ? (
            <Section title="Ne zaman kullanılır?">
              <T style={{ lineHeight: 23 }}>{d.when}</T>
            </Section>
          ) : null}

          {d.examples.length > 0 && (
            <Section title="Örnekler">
              {d.examples.map((e) => (
                <Example key={e.en} en={e.en} tr={e.tr} />
              ))}
            </Section>
          )}

          {d.notes.length > 0 && (
            <Section title="Önemli kullanım">
              {d.notes.map((n) => (
                <View
                  key={n.title}
                  style={{ backgroundColor: c.muted, borderRadius: radius.lg, borderCurve: "continuous", padding: space.lg, gap: space.sm }}
                >
                  <T weight="700">{n.title}</T>
                  {n.text ? (
                    <T size={14} tone="muted" style={{ lineHeight: 20 }}>
                      {n.text}
                    </T>
                  ) : null}
                  {n.items?.map((it) => (
                    <View key={it.en} style={{ flexDirection: "row", gap: space.sm, alignItems: "flex-start" }}>
                      <View style={{ width: 20, alignItems: "center", paddingTop: 2 }}>
                        {it.ok === true ? (
                          <Icon name="check" size={18} color={c.success} strokeWidth={2.4} />
                        ) : it.ok === false ? (
                          <Icon name="close" size={18} color={c.destructive} strokeWidth={2.4} />
                        ) : (
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary, marginTop: 6 }} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <T
                          weight="600"
                          style={it.ok === false ? { textDecorationLine: "line-through", color: c.mutedForeground } : undefined}
                        >
                          {it.en}
                        </T>
                        {it.tr ? (
                          <T size={14} tone="muted">
                            {it.tr}
                          </T>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </Section>
          )}
        </>
      ) : (
        <>
          {word.example_en ? (
            <Section title="Örnek">
              <Example en={word.example_en} tr={word.example_tr ?? ""} />
            </Section>
          ) : null}
          {word.usage_note ? (
            <Section title="Ne için kullanılır?">
              <T style={{ lineHeight: 23 }}>{word.usage_note}</T>
            </Section>
          ) : null}
        </>
      )}

      {word.synonyms.length > 0 && (
        <Section title="Eş anlamlılar">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {word.synonyms.map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </View>
        </Section>
      )}
    </Card>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <T size={12} weight="700" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.8 }}>
        {title}
      </T>
      {children}
    </View>
  );
}

/** An example sentence; tapping it reads the English aloud. */
export function Example({ en, tr }: { en: string; tr: string }) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => speak(en)}
      accessibilityRole="button"
      accessibilityHint="İngilizce cümleyi sesli okur"
      style={({ pressed }) => ({
        borderLeftWidth: 3,
        borderLeftColor: c.primary,
        paddingLeft: space.md,
        paddingVertical: 2,
        gap: 2,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <T weight="500" style={{ lineHeight: 22 }}>
        {en}
      </T>
      {tr ? (
        <T size={14} tone="muted">
          {tr}
        </T>
      ) : null}
    </Pressable>
  );
}
