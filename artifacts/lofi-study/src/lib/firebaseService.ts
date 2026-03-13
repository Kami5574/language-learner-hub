import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
  getDoc,
  setDoc,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { mockLeaderboard, mockVocabulary } from "./mockData";

const USE_MOCK = !import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.VITE_FIREBASE_API_KEY === "demo-key";

export interface VocabWord {
  id: string;
  word: string;
  pronunciation: string;
  meaning_vi: string;
  example: string;
  level: string;
}

export interface UserProfile {
  email: string;
  wordsLearned: number;
  pomodoroSessions: number;
  lastStudyDate: string;
  learnedWords: string[];
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  wordsLearned: number;
  pomodoroSessions: number;
  avatar: string;
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  if (USE_MOCK) {
    return {
      email: "demo@example.com",
      wordsLearned: 12,
      pomodoroSessions: 5,
      lastStudyDate: new Date().toISOString().split("T")[0],
      learnedWords: [],
    };
  }
  try {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch {
    return null;
  }
}

export async function createUserProfile(userId: string, email: string): Promise<void> {
  if (USE_MOCK) return;
  try {
    await setDoc(doc(db, "users", userId), {
      email,
      wordsLearned: 0,
      pomodoroSessions: 0,
      lastStudyDate: new Date().toISOString().split("T")[0],
      learnedWords: [],
    });
  } catch (e) {
    console.error("Error creating user profile:", e);
  }
}

export async function updatePomodoroSessions(userId: string, sessions: number): Promise<void> {
  if (USE_MOCK) return;
  try {
    await updateDoc(doc(db, "users", userId), {
      pomodoroSessions: sessions,
      lastStudyDate: new Date().toISOString().split("T")[0],
    });
  } catch (e) {
    console.error("Error updating pomodoro sessions:", e);
  }
}

export async function markWordLearned(userId: string, wordId: string, currentWords: string[], currentCount: number): Promise<void> {
  if (USE_MOCK) return;
  if (currentWords.includes(wordId)) return;
  try {
    await updateDoc(doc(db, "users", userId), {
      wordsLearned: currentCount + 1,
      learnedWords: [...currentWords, wordId],
    });
  } catch (e) {
    console.error("Error marking word learned:", e);
  }
}

export async function getVocabularyByLevel(level: string): Promise<VocabWord[]> {
  if (USE_MOCK) {
    return mockVocabulary.filter((w) => w.level === level);
  }
  try {
    const q = query(collection(db, "vocabulary"), where("level", "==", level));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as VocabWord));
  } catch {
    return mockVocabulary.filter((w) => w.level === level);
  }
}

export async function searchVocabulary(word: string): Promise<VocabWord[]> {
  if (USE_MOCK) {
    return mockVocabulary.filter((w) => w.word.toLowerCase().includes(word.toLowerCase()));
  }
  try {
    const q = query(
      collection(db, "vocabulary"),
      where("word", ">=", word.toLowerCase()),
      where("word", "<=", word.toLowerCase() + "\uf8ff"),
      limit(10)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as VocabWord));
  } catch {
    return mockVocabulary.filter((w) => w.word.toLowerCase().includes(word.toLowerCase()));
  }
}

export async function importVocabularyFromExcel(words: Omit<VocabWord, "id">[]): Promise<{ success: number; skipped: number }> {
  if (USE_MOCK) {
    return { success: words.length, skipped: 0 };
  }
  let success = 0;
  let skipped = 0;
  for (const word of words) {
    try {
      const q = query(collection(db, "vocabulary"), where("word", "==", word.word.toLowerCase()));
      const existing = await getDocs(q);
      if (!existing.empty) {
        skipped++;
        continue;
      }
      await addDoc(collection(db, "vocabulary"), {
        ...word,
        word: word.word.toLowerCase(),
      });
      success++;
    } catch {
      skipped++;
    }
  }
  return { success, skipped };
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  if (USE_MOCK) {
    return mockLeaderboard;
  }
  try {
    const q = query(collection(db, "users"), orderBy("wordsLearned", "desc"), limit(10));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d, i) => {
      const data = d.data() as UserProfile;
      return {
        rank: i + 1,
        name: data.email.split("@")[0],
        wordsLearned: data.wordsLearned,
        pomodoroSessions: data.pomodoroSessions,
        avatar: data.email[0].toUpperCase(),
      };
    });
  } catch {
    return mockLeaderboard;
  }
}
