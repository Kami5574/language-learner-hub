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
  deleteDoc,
  DocumentReference,
  startAfter
} from "firebase/firestore";
import { IS_MOCK_MODE, db } from "./firebase";
import { mockLeaderboard, mockVocabulary } from "./mockData";

export interface VocabWord {
  id: string;
  word: string;
  pronunciation: string;
  audioUrl: string;
  meaning_en: string;
  partOfSpeech: string;
  level: string;
}

export interface UserProfile {
  email: string;
  wordsLearned: number;
  pomodoroSessions: number;
  score: number;
  lastStudyDate: string;
  learnedWords: string[];
  bookmarkedWords?: string[];
  cardFlipIndexes?: Record<string, number>;
  dynamicNotes?: { id: string, text: string }[];
  dynamicTodos?: { id: string, text: string, completed: boolean, deadline?: string }[];
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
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
    score: 0,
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

export async function updatePomodoroSessions(userId: string, sessions: number, wordsCount: number, currentScore: number = 0): Promise<void> {
  const score = currentScore;
  if (IS_MOCK_MODE) {
    const p = getMockProfile(userId);
    if (p) saveMockProfile(userId, { ...p, pomodoroSessions: sessions, score, lastStudyDate: new Date().toISOString().split("T")[0] });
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

export async function addGameScore(userId: string, currentScore: number, amount: number): Promise<void> {
  const newScore = currentScore + amount;
  if (IS_MOCK_MODE) {
    const p = getMockProfile(userId);
    if (p) saveMockProfile(userId, { ...p, score: newScore });
    return;
  }
  if (!db) return;
  try {
    await updateDoc(doc(db, "users", userId), { score: newScore });
  } catch (e) {
    console.error("Error adding game score:", e);
  }
}

export async function toggleWordLearned(
  userId: string,
  wordId: string,
  currentWords: string[],
  currentScore: number
): Promise<{ isLearned: boolean; newScore: number; newWords: string[] }> {
  let newWords = [...currentWords];
  let isLearned = false;
  let newScore = currentScore;
  
  if (currentWords.includes(wordId)) {
    newWords = newWords.filter(w => w !== wordId);
    newScore = Math.max(0, currentScore - 1); // -1 penalty
  } else {
    newWords.push(wordId);
    isLearned = true;
    newScore = currentScore + 1; // +1 score for learning a word
  }

  if (IS_MOCK_MODE) {
    const p = getMockProfile(userId);
    if (p) saveMockProfile(userId, { ...p, wordsLearned: newWords.length, learnedWords: newWords, score: newScore });
    return { isLearned, newScore, newWords };
  }
  
  if (!db) return { isLearned, newScore, newWords };
  
  try {
    await updateDoc(doc(db, "users", userId), {
      wordsLearned: newWords.length,
      learnedWords: newWords,
      score: newScore
    });
  } catch (e) {
    console.error("Error toggling word learned:", e);
  }
  
  return { isLearned, newScore, newWords };
}

export async function getVocabularyByLevel(level: string): Promise<VocabWord[]> {
  const localSort = (words: VocabWord[]) => words.sort((a, b) => {
    const wordA = a.word || "";
    const wordB = b.word || "";
    return String(wordA).localeCompare(String(wordB));
  });

  if (IS_MOCK_MODE || !db) {
    if (level === "ALL") return localSort([...mockVocabulary]);
    return localSort(mockVocabulary.filter((w) => w.level === level));
  }
  try {
    const q = level === "ALL" 
      ? query(collection(db, "vocabulary"))
      : query(collection(db, "vocabulary"), where("level", "==", level));
    const snapshot = await getDocs(q);
    const words = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as VocabWord));
    return localSort(words);
  } catch (err) {
    console.error("Firebase fetch error:", err);
    if (level === "ALL") return localSort([...mockVocabulary]);
    return localSort(mockVocabulary.filter((w) => w.level === level));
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
  words: Omit<VocabWord, "id">[],
  onProgress?: (current: number, total: number) => void,
  checkAbort?: () => boolean
): Promise<{ success: number; skipped: number; updated: number; aborted?: boolean }> {
  const total = words.length;
  if (IS_MOCK_MODE) {
    if (onProgress) onProgress(total, total);
    return { success: total, skipped: 0, updated: 0 };
  }
  if (!db) {
    if (onProgress) onProgress(total, total);
    return { success: 0, skipped: total, updated: 0 };
  }
  let success = 0;
  let skipped = 0;
  let updated = 0;
  let current = 0;
  const history: { ref: DocumentReference; type: "added" | "updated"; originalData?: any }[] = [];
  
  for (const word of words) {
    if (checkAbort && checkAbort()) {
      for (const item of history.reverse()) {
        try {
          if (item.type === "added") {
            await deleteDoc(item.ref);
          } else if (item.type === "updated" && item.originalData) {
            await updateDoc(item.ref, item.originalData);
          }
        } catch {}
      }
      return { success: 0, skipped: 0, updated: 0, aborted: true };
    }

    try {
      const q = query(collection(db, "vocabulary"), where("word", "==", word.word.toLowerCase()));
      const existing = await getDocs(q);
      if (!existing.empty) {
        const docSnap = existing.docs[0];
        const ref = docSnap.ref;
        const originalData = docSnap.data();
        await updateDoc(ref, { 
          pronunciation: word.pronunciation,
          audioUrl: word.audioUrl,
          meaning_en: word.meaning_en,
          partOfSpeech: word.partOfSpeech,
          level: word.level
        });
        history.push({ ref, type: "updated", originalData });
        updated++;
      } else {
        const docRef = await addDoc(collection(db, "vocabulary"), { ...word, word: word.word.toLowerCase() });
        history.push({ ref: docRef, type: "added" });
        success++;
      }
    } catch {
      skipped++;
    }
    current++;
    if (onProgress) onProgress(current, total);
  }
  return { success, skipped, updated };
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  if (IS_MOCK_MODE) return [];
  if (!db) return [];
  try {
    const q = query(collection(db, "users"), orderBy("score", "desc"), limit(10));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d, i) => {
      const data = d.data() as UserProfile;
      return {
        rank: i + 1,
        name: data.email.split("@")[0],
        score: data.score || (data.wordsLearned + data.pomodoroSessions) || 0,
        wordsLearned: data.wordsLearned,
        pomodoroSessions: data.pomodoroSessions,
        avatar: data.email[0].toUpperCase(),
      };
    });
  } catch {
    return mockLeaderboard;
  }
}

export async function getVocabularyByLevelPaginated(
  level: string, 
  limitCount: number = 30, 
  lastDoc: any = null
): Promise<{ words: VocabWord[], lastDoc: any, hasMore: boolean }> {
  if (IS_MOCK_MODE || !db) {
    let list = level === "ALL" ? [...mockVocabulary] : mockVocabulary.filter(w => w.level === level);
    list = list.sort((a, b) => String(a.word || "").localeCompare(String(b.word || "")));
    
    const startIndex = typeof lastDoc === 'number' ? lastDoc : 0;
    const sliced = list.slice(startIndex, startIndex + limitCount);
    
    return {
      words: sliced,
      lastDoc: startIndex + limitCount,
      hasMore: startIndex + limitCount < list.length
    };
  }

  try {
    let q;
    const coll = collection(db, "vocabulary");
    
    if (level === "ALL") {
      if (lastDoc) {
        q = query(coll, startAfter(lastDoc), limit(limitCount));
      } else {
        q = query(coll, limit(limitCount));
      }
    } else {
      if (lastDoc) {
        q = query(coll, where("level", "==", level), startAfter(lastDoc), limit(limitCount));
      } else {
        q = query(coll, where("level", "==", level), limit(limitCount));
      }
    }

    const snapshot = await getDocs(q);
    const words = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as VocabWord));
    const newLastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
    
    return {
      words,
      lastDoc: newLastDoc,
      hasMore: snapshot.docs.length === limitCount
    };
  } catch (err) {
    console.error("Paginated fetch error:", err);
    return { words: [], lastDoc: null, hasMore: false };
  }
}

export async function getRandomLSRContent(count: number = 5, level: string = "ALL"): Promise<VocabWord[]> {
  try {
    const allWords = await getVocabularyByLevel(level);
    
    const validWords = allWords.filter(w => 
      w.word?.trim() && 
      w.meaning_en?.trim() && 
      w.pronunciation?.trim() && 
      w.audioUrl?.trim() &&
      w.partOfSpeech?.trim() &&
      w.level?.trim()
    );

    // Shuffle and pick random
    const shuffled = [...validWords].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  } catch (error) {
    console.error("Error fetching random LSR content:", error);
    return [];
  }
}


export async function toggleWordBookmark(userId: string, wordId: string, currentBookmarks: string[]) {
  if (IS_MOCK_MODE || !db) return;
  const isBookmarked = currentBookmarks.includes(wordId);
  const newBookmarks = isBookmarked 
    ? currentBookmarks.filter(id => id !== wordId)
    : [...currentBookmarks, wordId];
  
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    bookmarkedWords: newBookmarks
  });
}

export async function updateCardFlipIndex(userId: string, level: string, index: number, currentIndexes: Record<string, number>) {
  if (IS_MOCK_MODE || !db) return;
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    cardFlipIndexes: {
      ...currentIndexes,
      [level]: index
    }
  });
}

export async function updateDynamicIslandData(userId: string, data: { dynamicNotes?: any[], dynamicTodos?: any[] }) {
  if (IS_MOCK_MODE || !db) return;
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, data);
}
