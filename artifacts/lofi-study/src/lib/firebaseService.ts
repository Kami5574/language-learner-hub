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
} from "firebase/firestore";
import { IS_MOCK_MODE, db } from "./firebase";
import { mockLeaderboard, mockVocabulary } from "./mockData";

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

function getMockProfile(uid: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(`lofi_profile_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveMockProfile(uid: string, profile: UserProfile) {
  try {
    localStorage.setItem(`lofi_profile_${uid}`, JSON.stringify(profile));
  } catch {}
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  if (IS_MOCK_MODE) {
    return getMockProfile(userId);
  }
  if (!db) return null;
  try {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) return docSnap.data() as UserProfile;
    return null;
  } catch {
    return null;
  }
}

export async function createUserProfile(userId: string, email: string): Promise<void> {
  const profile: UserProfile = {
    email,
    wordsLearned: 0,
    pomodoroSessions: 0,
    lastStudyDate: new Date().toISOString().split("T")[0],
    learnedWords: [],
  };
  if (IS_MOCK_MODE) {
    saveMockProfile(userId, profile);
    return;
  }
  if (!db) return;
  try {
    await setDoc(doc(db, "users", userId), profile);
  } catch (e) {
    console.error("Error creating user profile:", e);
  }
}

export async function updatePomodoroSessions(userId: string, sessions: number): Promise<void> {
  if (IS_MOCK_MODE) {
    const p = getMockProfile(userId);
    if (p) saveMockProfile(userId, { ...p, pomodoroSessions: sessions, lastStudyDate: new Date().toISOString().split("T")[0] });
    return;
  }
  if (!db) return;
  try {
    await updateDoc(doc(db, "users", userId), {
      pomodoroSessions: sessions,
      lastStudyDate: new Date().toISOString().split("T")[0],
    });
  } catch (e) {
    console.error("Error updating pomodoro sessions:", e);
  }
}

export async function markWordLearned(
  userId: string,
  wordId: string,
  currentWords: string[],
  currentCount: number
): Promise<void> {
  if (currentWords.includes(wordId)) return;
  const newWords = [...currentWords, wordId];
  const newCount = currentCount + 1;
  if (IS_MOCK_MODE) {
    const p = getMockProfile(userId);
    if (p) saveMockProfile(userId, { ...p, wordsLearned: newCount, learnedWords: newWords });
    return;
  }
  if (!db) return;
  try {
    await updateDoc(doc(db, "users", userId), {
      wordsLearned: newCount,
      learnedWords: newWords,
    });
  } catch (e) {
    console.error("Error marking word learned:", e);
  }
}

export async function getVocabularyByLevel(level: string): Promise<VocabWord[]> {
  if (IS_MOCK_MODE) {
    return mockVocabulary.filter((w) => w.level === level);
  }
  if (!db) return mockVocabulary.filter((w) => w.level === level);
  try {
    const q = query(collection(db, "vocabulary"), where("level", "==", level));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as VocabWord));
  } catch {
    return mockVocabulary.filter((w) => w.level === level);
  }
}

export async function searchVocabulary(word: string): Promise<VocabWord[]> {
  if (IS_MOCK_MODE) {
    return mockVocabulary.filter((w) => w.word.toLowerCase().includes(word.toLowerCase()));
  }
  if (!db) return mockVocabulary.filter((w) => w.word.toLowerCase().includes(word.toLowerCase()));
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

export async function importVocabularyFromExcel(
  words: Omit<VocabWord, "id">[]
): Promise<{ success: number; skipped: number }> {
  if (IS_MOCK_MODE) return { success: words.length, skipped: 0 };
  if (!db) return { success: 0, skipped: words.length };
  let success = 0;
  let skipped = 0;
  for (const word of words) {
    try {
      const q = query(collection(db, "vocabulary"), where("word", "==", word.word.toLowerCase()));
      const existing = await getDocs(q);
      if (!existing.empty) { skipped++; continue; }
      await addDoc(collection(db, "vocabulary"), { ...word, word: word.word.toLowerCase() });
      success++;
    } catch {
      skipped++;
    }
  }
  return { success, skipped };
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  if (IS_MOCK_MODE) return mockLeaderboard;
  if (!db) return mockLeaderboard;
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
