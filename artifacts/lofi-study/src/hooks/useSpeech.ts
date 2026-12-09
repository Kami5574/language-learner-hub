import { useState, useCallback, useEffect } from 'react';

// Cần thêm khai báo type cho window.SpeechRecognition cho TypeScript
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useSpeech() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognition, setRecognition] = useState<any>(null);

  // Khởi tạo SpeechRecognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const reco = new SpeechRecognition();
        reco.continuous = false;
        reco.interimResults = false;
        reco.lang = 'en-US'; // Hoặc ngôn ngữ bạn muốn học

        reco.onresult = (event: any) => {
          const text = event.results[0][0].transcript;
          setTranscript(text);
          setIsListening(false);
        };

        reco.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsListening(false);
        };

        reco.onend = () => {
          setIsListening(false);
        };

        setRecognition(reco);
      }
    }
  }, []);

  const listen = useCallback(() => {
    if (recognition) {
      setTranscript('');
      setIsListening(true);
      try {
        recognition.start();
      } catch (e) {
        console.error(e);
        setIsListening(false);
      }
    } else {
      alert("Your browser does not support Speech Recognition. Please try using Chrome.");
    }
  }, [recognition]);

  const stopListening = useCallback(() => {
    if (recognition && isListening) {
      recognition.stop();
      setIsListening(false);
    }
  }, [recognition, isListening]);

  // Đọc từ audioUrl
  const playAudioUrl = useCallback((url: string, onEnd?: () => void) => {
    if (!url) return;
    setIsSpeaking(true);
    const audio = new Audio(url);
    audio.onended = () => {
      setIsSpeaking(false);
      if (onEnd) onEnd();
    };
    audio.onerror = () => {
      console.error("Audio playback error");
      setIsSpeaking(false);
      if (onEnd) onEnd(); // Vẫn gọi onEnd để không block người dùng nếu lỗi
    };
    audio.play().catch(e => {
      console.error(e);
      setIsSpeaking(false);
    });
  }, []);

  const calculatePronunciationScore = (targetText: string, spokenText: string): number => {
    if (!spokenText || !targetText) return 0;
    
    // Một thuật toán chấm điểm đơn giản: tính số từ khớp nhau (không phân biệt hoa thường, dấu câu)
    const normalize = (t: string) => t.toLowerCase().replace(/[.,?!]/g, '').trim().split(/\s+/);
    const targetWords = normalize(targetText);
    const spokenWords = normalize(spokenText);

    let matchCount = 0;
    const usedSpokenIndices = new Set();

    for (const targetWord of targetWords) {
      for (let i = 0; i < spokenWords.length; i++) {
        if (!usedSpokenIndices.has(i) && spokenWords[i] === targetWord) {
          matchCount++;
          usedSpokenIndices.add(i);
          break;
        }
      }
    }

    const score = Math.round((matchCount / targetWords.length) * 100);
    return Math.min(100, Math.max(0, score));
  };

  return {
    listen,
    stopListening,
    playAudioUrl,
    isListening,
    isSpeaking,
    transcript,
    calculatePronunciationScore
  };
}
