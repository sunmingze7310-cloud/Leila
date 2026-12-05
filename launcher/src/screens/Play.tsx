import { ArrowUpRight, Check, Cpu, Gauge, Gamepad2, ListChecks, Square } from "lucide-react";
import { motion } from "motion/react";
import { GlowCard } from "../components/GlowCard";
import logo from "../assets/logo.png";
import { LaunchCard } from "../components/LaunchCard";
import { QuickSettings } from "../components/QuickSettings";
import { Options, Progress, Report, Status, View } from "../lib/api";

const heroArt = Object.values(import.meta.glob<string>("../assets/local/hero.*", { eager: true, query: "?url", import: "default" }))[0];

const UPSCALER: Record<string, string> = { off: "原生分辨率", dlaa: "DLAA", quality: "DLSS 质量", balanced: "DLSS 平衡", performance: "DLSS 性能", ultraperformance: "DLSS 超级性能" };
const PRESET: Record<string, string> = { max: "极致性能", low: "低", medium: "中", high: "高", custom: "自定义" };

const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay, type: "spring" as const } });

export function Play({
  view,
  report,
  status,
  progress,
  onLibrary,
  onSettings,
  onPrerequisites,
  onLaunch,
  onBuildShaders,
  onStop,
  onOptions,
  onPreset,
}: {
  view: View;
  report: Report | null;
  status: Status;
  progress: Progress | null;
  onLibrary: () => void;
  onSettings: () => void;
  onPrerequisites: () => void;
  onLaunch: () => void;
  onBuildShaders: () => void;
  onStop: () => void;
  onOptions: (o: Options) => void;
  onPreset: (name: string) => void;
}) {
  const o = view.config.options;
  const hasBuild = Boolean(view.config.gameDir);
  const running = status.state === "running";
  const preparing = status.state === "preparing";
  const pct = progress && progress.total > 0 ? Math.min(100, (progress.current / progress.total) * 100) : null;
  const preset = PRESET[o.preset] ?? (o.preset === "custom" ? "自定义" : o.preset.charAt(0).toUpperCase() + o.preset.slice(1));

  const hint = !view.engineBundled
    ? "此版本的 Leila 编译时未包含引擎组件。"
    : running
      ? status.message
      : preparing
        ? progress?.detail || progress?.label || status.message
        : status.state === "error"
          ? status.message
          : !hasBuild
            ? "请先在“游戏库”中添加游戏文件。"
            : !view.shadersReady
              ? "可先点击编译着色器，或直接点启动游戏（启动前会自动编译）。"
              : "已就绪";

  const label = running ? "运行中" : preparing ? (pct != null ? `${pct.toFixed(0)}%` : progress?.label ?? "准备中") : hasBuild ? "启动游戏" : "添加游戏";

  return (
    <div className="page home-page">

      <motion.div className="home-banner-wrap" {...rise(0.1)}>
        <div className="home-banner-glow" />
        <GlowCard className="home-banner" beam>
          <div className="home-banner-wrapper">
            <div className="home-brand-line">
              <img src={logo} alt="" />
              <span>
                欢迎使用 <b>Leila</b>
              </span>
            </div>
            <h1 className="home-banner-title">{running ? "正在游玩" : preparing ? progress?.label ?? "准备中" : hasBuild ? "已准备好游玩" : "请添加游戏文件"}</h1>
            {(running || preparing) && (
              <div className="home-banner-actions">
                <button className="home-stop" onClick={onStop}>
                  <Square size={12} fill="currentColor" /> {preparing ? "取消" : "停止"}
                </button>
              </div>
            )}
            {!running && !preparing && hasBuild && view.engineBundled && (
              <div className="home-banner-actions">
                <button className={`home-stop home-build ${view.shadersReady ? "" : "needed"}`} onClick={onBuildShaders} disabled={view.shadersReady}>
                  {view.shadersReady ? <Check size={14} /> : <Cpu size={14} />} {view.shadersReady ? "着色器已就绪" : "编译着色器"}
                </button>
              </div>
            )}
            <span className={`home-banner-hint ${status.state === "error" ? "error" : ""}`}>{hint}</span>
          </div>
        </GlowCard>
        {heroArt && <img className="home-banner-art" src={heroArt} alt="" />}
        <QuickSettings options={o} report={report} locked={running || preparing} onChange={onOptions} onPreset={onPreset} onMore={onSettings} />
        <div className="home-launch-card">
          <LaunchCard
            mode={running ? "running" : preparing ? "busy" : hasBuild ? "launch" : "add"}
            percent={pct}
            label={label.toUpperCase()}
            disabled={!view.engineBundled || running || preparing}
            onClick={hasBuild ? onLaunch : onLibrary}
          />
        </div>
      </motion.div>

      <motion.div className="home-strip" {...rise(0.2)}>
        <Stat icon={<Gamepad2 size={16} />} value={hasBuild ? "已添加" : "未添加"} label="游戏文件" sub={hasBuild ? "前往游戏库更改" : "前往游戏库添加"} tone={hasBuild ? "good" : "warn"} onClick={onLibrary} />
        <Stat icon={<Gauge size={16} />} value={preset} label="画面设置" sub={`${o.console === "series-x" ? "Series X" : "Series S"} / ${UPSCALER[o.dlss] ?? o.dlss}`} onClick={onSettings} />
        <Stat icon={<ListChecks size={16} />} value="检测" label="运行环境" sub="驱动、运行库、内存与磁盘空间" onClick={onPrerequisites} />
      </motion.div>
    </div>
  );
}

function Stat({ icon, value, label, sub, tone, onClick }: { icon: React.ReactNode; value: string; label: string; sub: string; tone?: string; onClick: () => void }) {
  return (
    <button className={`home-stat ${tone ? `tone-${tone}` : ""}`} onClick={onClick}>
      <span className="home-stat-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{sub}</small>
      </div>
      <ArrowUpRight size={14} className="home-stat-go" />
    </button>
  );
}
