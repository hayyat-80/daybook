import vocab from "@/data/german/a1/vocab.json";
import grammar from "@/data/german/a1/grammar.json";
import conversations from "@/data/german/a1/conversations.json";
import placement from "@/data/german/assessments/a1-placement.json";

import type { ConversationScenario, GermanWord, GrammarTopic, PlacementQuestion } from "@/types/german";

export function getVocabPack(): GermanWord[] {
  return vocab as GermanWord[];
}

export function getGrammarPack(): GrammarTopic[] {
  return (grammar as GrammarTopic[]).toSorted((a, b) => a.order - b.order);
}

export function getConversations(): ConversationScenario[] {
  return conversations as ConversationScenario[];
}

export function getPlacementQuestions(): PlacementQuestion[] {
  return placement as PlacementQuestion[];
}

export function wordById(id: string): GermanWord | undefined {
  return getVocabPack().find((w) => w.id === id);
}

export function grammarById(id: string): GrammarTopic | undefined {
  return getGrammarPack().find((g) => g.id === id);
}
