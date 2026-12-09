import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Bell } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface Notification {
  id: string;
  title: string;
  message: string;
  duration?: number;
}

const INTERVALS = [
  { label: "1 week", ms: 7 * 24 * 60 * 60 * 1000 },
  { label: "3 days", ms: 3 * 24 * 60 * 60 * 1000 },
  { label: "1 day", ms: 24 * 60 * 60 * 1000 },
  { label: "12 hours", ms: 12 * 60 * 60 * 1000 },
  { label: "6 hours", ms: 6 * 60 * 60 * 1000 },
  { label: "3 hours", ms: 3 * 60 * 60 * 1000 },
  { label: "1 hour", ms: 60 * 60 * 1000 },
  { label: "30 minutes", ms: 30 * 60 * 1000 },
  { label: "15 minutes", ms: 15 * 60 * 1000 },
  { label: "5 minutes", ms: 5 * 60 * 1000 },
  { label: "1 minute", ms: 60 * 1000 },
  { label: "30 seconds", ms: 30 * 1000 },
  { label: "15 seconds", ms: 15 * 1000 },
  { label: "10 seconds", ms: 10 * 1000 },
];

export default function NotificationManager() {
  const { userProfile } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifiedMap, setNotifiedMap] = useState<Record<string, boolean>>({});
  const initializedTasks = useRef<Record<string, boolean>>({});

  // Initial welcome notification
  useEffect(() => {
    setNotifications([{
      id: "welcome-alert-" + Date.now(),
      title: "Notice",
      message: "As the creator of this website is broke, please do not abuse chatbot or AI features (only 20 requests/day)",
      duration: 10000
    }]);
  }, []);

  // Global event listener for custom notifications
  useEffect(() => {
    const handleGlobalNotification = (e: CustomEvent) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString() + Math.random(),
        ...e.detail
      }]);
    };
    window.addEventListener("app-notification", handleGlobalNotification as EventListener);
    return () => window.removeEventListener("app-notification", handleGlobalNotification as EventListener);
  }, []);

  useEffect(() => {
    if (!userProfile?.dynamicTodos) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const newNotifications: Notification[] = [];
      const updatedNotifiedMap = { ...notifiedMap };
      let mapChanged = false;

      userProfile.dynamicTodos!.forEach((todo: any) => {
        if (!todo.deadline || todo.completed) return;
        const target = new Date(todo.deadline).getTime();
        const diff = target - now;

        // Nếu task này mới xuất hiện lần đầu sau khi load trang, ta mark tất cả các mốc đã qua là "đã thông báo" để không bị spam
        if (!initializedTasks.current[todo.id]) {
          initializedTasks.current[todo.id] = true;
          if (diff <= 0) {
            updatedNotifiedMap[`${todo.id}-overdue`] = true;
            mapChanged = true;
          }
          for (const intv of INTERVALS) {
            if (diff <= intv.ms) {
              updatedNotifiedMap[`${todo.id}-${intv.label}`] = true;
              mapChanged = true;
            }
          }
          return; // Lần đầu tiên chỉ khởi tạo trạng thái, không hiện thông báo
        }

        if (diff <= 0) {
          const key = `${todo.id}-overdue`;
          if (!updatedNotifiedMap[key]) {
            newNotifications.push({
              id: Date.now().toString() + Math.random(),
              title: "Task Overdue!",
              message: `Your task "${todo.text}" is overdue!`,
              duration: 8000
            });
            updatedNotifiedMap[key] = true;
            mapChanged = true;
          }
          return;
        }

        // Kiểm tra xem có vượt mốc thời gian nào không
        for (const intv of INTERVALS) {
          const key = `${todo.id}-${intv.label}`;
          if (diff <= intv.ms && !updatedNotifiedMap[key]) {
            newNotifications.push({
              id: Date.now().toString() + Math.random(),
              title: "Task Reminder",
              message: `"${todo.text}" is due in ${intv.label}!`,
              duration: 5000
            });
            updatedNotifiedMap[key] = true;
            mapChanged = true;
          }
        }
      });

      if (newNotifications.length > 0) {
        setNotifications((prev) => [...prev, ...newNotifications]);
      }
      if (mapChanged) {
        setNotifiedMap(updatedNotifiedMap);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [userProfile?.dynamicTodos, notifiedMap]);

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {notifications.map((notif) => (
          <NotificationItem key={notif.id} notif={notif} onRemove={removeNotification} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function NotificationItem({ notif, onRemove }: { notif: Notification; onRemove: (id: string) => void }) {
  const [isHovered, setIsHovered] = useState(false);
  const duration = notif.duration || 5000;
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 50) {
          onRemove(notif.id);
          clearInterval(interval);
          return 0;
        }
        return prev - 50;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [isHovered, notif.id, onRemove]);

  return (
    <motion.div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={{ opacity: 0, x: 50, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 50, scale: 0.95, transition: { duration: 0.3 } }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="bg-black/80 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-2xl pointer-events-auto flex flex-col gap-2 w-72 overflow-hidden relative"
    >
      <div className="flex items-start gap-3">
        <div className="bg-amber-500/20 text-amber-400 p-2 rounded-full flex-shrink-0">
          <Bell size={16} />
        </div>
        <div className="flex-1">
          <h4 className="text-white text-sm font-bold">{notif.title}</h4>
          <p className="text-white/70 text-xs mt-1">{notif.message}</p>
        </div>
      </div>
      {/* Progress Bar */}
      <div 
        className="absolute bottom-0 left-0 h-1 bg-amber-500/50" 
        style={{ width: `${(timeLeft / duration) * 100}%`, transition: "width 50ms linear" }} 
      />
    </motion.div>
  );
}
