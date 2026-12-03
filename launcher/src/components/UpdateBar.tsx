import { Download, Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { api, Progress, Update } from "../lib/api";

export function UpdateBar({ progress, busy }: { progress: Progress | null; busy: boolean }) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [hidden, setHidden] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.checkUpdate().then(setUpdate).catch(() => setUpdate(null));
  }, []);

  const install = async () => {
    setError("");
    setInstalling(true);
    try {
      await api.installUpdate();
    } catch (e) {
      setError(String(e));
      setInstalling(false);
    }
  };

  const live = installing && progress?.stage === "update" ? progress : null;
  const pct = live && live.total > 0 ? Math.round((live.current / live.total) * 100) : null;
  const firstLine = update?.notes.split(/\r?\n/).find((l) => l.trim())?.replace(/^[#*\-\s]+/, "") ?? "";

  return (
    <AnimatePresence>
      {update && !hidden && (
        <motion.div className="update-bar" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
          <span className="update-dot" />
          <div className="update-text">
            <strong>发现新版本 Leila {update.version}</strong>
            <span>{error || (installing ? (pct != null ? `正在下载 ${pct}%` : "正在下载") : firstLine || "新版本已准备好安装。")}</span>
          </div>
          {installing && pct != null && (
            <div className="update-track">
              <i style={{ width: `${pct}%` }} />
            </div>
          )}
          <button className="update-go" disabled={installing || busy} title={busy ? "请先关闭游戏" : undefined} onClick={() => void install()}>
            {installing ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {installing ? "更新中" : "立即更新"}
          </button>
          {!installing && (
            <button className="update-close" aria-label="稍后再说" onClick={() => setHidden(true)}>
              <X size={14} />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}