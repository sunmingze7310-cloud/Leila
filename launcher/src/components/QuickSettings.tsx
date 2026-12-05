import { ChevronDown, Gamepad2, Gauge, Keyboard, Layers, Maximize, SlidersHorizontal, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { Options, Report } from "../lib/api";

type Pick<T> = { value: T; label: string; disabled?: boolean };

function Line<T extends string | boolean>({
  icon,
  label,
  value,
  picks,
  onPick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  value: T;
  picks: Pick<T>[];
  onPick: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="quick-line">
      <span className="quick-label">
        {icon}
        {label}
      </span>
      <div className="quick-picks">
        {picks.map((p) => (
          <button key={String(p.value)} aria-pressed={p.value === value} disabled={disabled || p.disabled} onClick={() => onPick(p.value)}>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const PRESET: Record<string, string> = { max: "极致性能", low: "低", medium: "中", high: "高", custom: "自定义" };
const DLSS: Record<string, string> = { off: "关闭", quality: "质量", balanced: "平衡", performance: "性能", ultraperformance: "超级性能（实验性）", dlaa: "DLAA" };
const FRAMES: Record<string, string> = { off: "关闭", dlss: "DLSS", fsr: "FSR" };

export function QuickSettings({
  options,
  report,
  locked,
  onChange,
  onPreset,
  onMore,
}: {
  options: Options;
  report: Report | null;
  locked: boolean;
  onChange: (o: Options) => void;
  onPreset: (name: string) => void;
  onMore: () => void;
}) {
  const [open, setOpen] = useState(false);
  const o = options;
  const gpu = report?.specs.gpu;
  const rtx = Boolean(gpu && gpu.vendor === "NVIDIA" && gpu.name.toUpperCase().includes("RTX"));
  const dlssFrames = Boolean(gpu && /RTX\s*(30|40|50)\d\d/i.test(gpu.name));
  const set = (patch: Partial<Options>) => onChange({ ...o, ...patch });
  const preset = ["max", "low", "medium", "high"].includes(o.preset) ? o.preset : "custom";
  const dlss = rtx ? o.dlss : "off";
  const onOff: Pick<boolean>[] = [
    { value: true, label: "开" },
    { value: false, label: "关" },
  ];

  return (
    <aside className={`quick-panel ${open ? "open" : ""}`}>
      <button className="quick-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="quick-title">
          <SlidersHorizontal size={13} /> 快捷设置
        </span>
        <ChevronDown size={14} className="quick-chevron" />
      </button>
      {!open && (
        <button className="quick-chips" onClick={() => setOpen(true)}>
          <span>
            {o.mouseKeyboard ? <Keyboard size={12} /> : <Gamepad2 size={12} />}
            {o.mouseKeyboard ? "键鼠" : "手柄"}
          </span>
          <span>
            <Gauge size={12} />
            {PRESET[preset]}
          </span>
          <span>
            <Sparkles size={12} />
            {dlss === "off" ? "关闭 DLSS" : `DLSS ${DLSS[dlss] ?? dlss}`}
          </span>
          <span>
            <Layers size={12} />
            {o.frameGen === "off" || (o.frameGen === "dlss" && !dlssFrames) ? "无补帧" : FRAMES[o.frameGen]}
          </span>
        </button>
      )}
      {open && (
        <div className="quick-body">
          <Line
            icon={o.mouseKeyboard ? <Keyboard size={13} /> : <Gamepad2 size={13} />}
            label="控制方式"
            value={o.mouseKeyboard}
            disabled={locked}
            onPick={(v) => set({ mouseKeyboard: v })}
            picks={[
              { value: true, label: "键鼠" },
              { value: false, label: "手柄" },
            ]}
          />
          <Line
            icon={<Gauge size={13} />}
            label="画质"
            value={preset}
            disabled={locked}
            onPick={(v) => v !== "custom" && onPreset(v)}
            picks={[
              { value: "max", label: "极致性能" },
              { value: "low", label: "低" },
              { value: "medium", label: "中" },
              { value: "high", label: "高" },
            ]}
          />
          <Line
            icon={<Sparkles size={13} />}
            label="DLSS"
            value={dlss}
            disabled={locked || !rtx}
            onPick={(v) => set({ dlss: v, frameGen: v === "off" ? "off" : o.frameGen })}
            picks={[
              { value: "off", label: "关闭" },
              { value: "quality", label: "质量" },
              { value: "balanced", label: "平衡" },
              { value: "performance", label: "性能" },
              { value: "ultraperformance", label: "超级（实验）" },
            ]}
          />
          <Line
            icon={<Layers size={13} />}
            label="帧生成"
            value={o.frameGen}
            disabled={locked || (rtx && o.dlss === "off")}
            onPick={(v) => set({ frameGen: v })}
            picks={[
              { value: "off", label: "关闭" },
              { value: "dlss", label: "DLSS", disabled: !rtx || !dlssFrames },
              { value: "fsr", label: "FSR" },
            ]}
          />
          <Line icon={<Maximize size={13} />} label="全屏" value={o.fullscreen} disabled={locked} onPick={(v) => set({ fullscreen: v })} picks={onOff} />
          <Line icon={<Wand2 size={13} />} label="修改器" value={o.modMenu} disabled={locked} onPick={(v) => set({ modMenu: v })} picks={onOff} />
          <button className="quick-more" onClick={onMore}>
            全部设置
          </button>
        </div>
      )}
    </aside>
  );
}
