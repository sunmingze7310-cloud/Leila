import { AnimatePresence, motion } from "motion/react";
import { Cpu, FolderOpen, Gauge, Info, MemoryStick, Monitor, Mountain, RefreshCw, Sparkles, SunMedium, Wand2, Wrench } from "lucide-react";
import { useState } from "react";
import logo from "../assets/logo.png";
import { Graphics, Options, Report, View } from "../lib/api";

const TABS = [
  { id: "pc", name: "你的电脑", icon: Cpu },
  { id: "display", name: "显示", icon: Monitor },
  { id: "world", name: "世界细节", icon: Mountain },
  { id: "light", name: "光照与阴影", icon: SunMedium },
  { id: "effects", name: "画面特效", icon: Wand2 },
  { id: "engine", name: "引擎设置", icon: Wrench },
  { id: "about", name: "关于 Leila", icon: Info },
];

const PRESETS = [
  { id: "max", title: "Leila 极致性能", detail: "全部调至最低并开启 DLSS 超级性能，帧数最高。实验性功能，可能有 Bug。" },
  { id: "low", title: "低", detail: "更短的渲染距离，更少的特效，适合老旧 CPU。" },
  { id: "medium", title: "中", detail: "大多数电脑推荐的均衡画质起点。" },
  { id: "high", title: "高", detail: "完整细节距离，更清晰的纹理与阴影。" },
];

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="settings-card glass-card">
      <h3>{title}</h3>
      {description && <p className="card-description">{description}</p>}
      {children}
    </section>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="setting-row">
      <div>
        <strong>{title}</strong>
        {hint && <p>{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ title, hint, checked, onChange, disabled }: { title: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Row title={title} hint={hint}>
      <button className="toggle" role="switch" aria-label={title} aria-checked={checked} onClick={() => onChange(!checked)} disabled={disabled}>
        <span />
      </button>
    </Row>
  );
}

function Choice<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="segment-control">
      {options.map((o) => (
        <button key={String(o.value)} aria-pressed={o.value === value} disabled={disabled || o.disabled} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Range({ value, min, max, step, onChange, format }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="range">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span>{format ? format(value) : value}</span>
    </label>
  );
}

export function Settings({
  view,
  report,
  onChange,
  onPreset,
  onRecommended,
  onPreloadAgain,
  onOpen,
  onCredits,
}: {
  view: View;
  report: Report | null;
  onChange: (o: Options) => void;
  onPreset: (name: string) => void;
  onRecommended: () => void;
  onPreloadAgain: () => void;
  onOpen: (which: string) => void;
  onCredits: () => void;
}) {
  const [tab, setTab] = useState("pc");
  const o = view.config.options;
  const g = o.graphics;
  const gpu = report?.specs.gpu;
  const rtx = Boolean(gpu && gpu.vendor === "NVIDIA" && gpu.name.toUpperCase().includes("RTX"));
  const rtx40 = Boolean(gpu && /RTX\s*(40|50)\d\d/i.test(gpu.name));
  const rtx30 = Boolean(gpu && /RTX\s*30\d\d/i.test(gpu.name));
  const rtx50 = Boolean(gpu && /RTX\s*50\d\d/i.test(gpu.name));
  const set = (patch: Partial<Options>) => onChange({ ...o, ...patch });
  const setG = (patch: Partial<Graphics>) => onChange({ ...o, preset: "custom", graphics: { ...g, ...patch } });
  const e = report?.estimate;
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div className="page settings-page">
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="设置分类">
          {TABS.map((t) => (
            <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
              <t.icon size={16} />
              {t.name}
              {tab === t.id && <motion.i layoutId="setting-marker" />}
            </button>
          ))}
        </nav>
        <section className="settings-content">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>

              {!view.settingsFound && tab !== "pc" && tab !== "about" && (
                <p className="inline-notice">你的设置将在游戏首次启动后生效。</p>
              )}

              {tab === "pc" && (
                <>
                  <div className="spec-grid" style={{ marginBottom: 15 }}>
                    <Spec icon={<Cpu size={17} />} label="处理器" value={report ? `${report.specs.cpu}` : "读取中..."} sub={report ? `${report.specs.threads} 线程` : ""} />
                    <Spec icon={<Monitor size={17} />} label="显卡" value={gpu ? gpu.name : report ? "未检测到" : "读取中..."} sub={gpu ? `${Math.round(gpu.vramMb / 1024)} GB 显存` : ""} />
                    <Spec icon={<MemoryStick size={17} />} label="内存" value={report ? `${Math.round(report.specs.ramMb / 1024)} GB` : "读取中..."} sub="系统内存" />
                    <Spec icon={<Gauge size={17} />} label="系统" value={report ? report.specs.os : "读取中..."} sub="Windows" />
                  </div>
                  {e && (
                    <>
                      <Card title="性能评估" description={e.basis}>
                        <div className="perf">
                          <div className="perf-head">
                            <strong>{e.fps}</strong>
                            <span className={`perf-label s${e.score}`}>{e.label}</span>
                          </div>
                          <div className="perf-meter">
                            {e.measured && (
                              <>
                                <span className="perf-span" style={{ left: `${(Math.min(e.measured.low, 30) / 30) * 100}%`, width: `${((Math.min(e.measured.high, 30) - Math.min(e.measured.low, 30)) / 30) * 100}%` }} />
                                <span className="perf-mark" style={{ left: `${(Math.min(e.measured.median, 30) / 30) * 100}%` }} />
                              </>
                            )}
                            {[0, 10, 20, 30].map((n) => (
                              <i key={n} style={{ left: `${(n / 30) * 100}%` }}>
                                {n}
                              </i>
                            ))}
                          </div>
                          {e.measured ? (
                            <p className="perf-sub">
                              上次运行：通常在 {e.measured.low.toFixed(0)} 到 {e.measured.high.toFixed(0)} FPS 之间。
                            </p>
                          ) : (
                            <p className="perf-sub">游玩一次后，这里会显示你的真实帧率。</p>
                          )}
                        </div>
                        <button className="primary-button" onClick={onRecommended}>
                          <Sparkles size={15} /> 应用推荐设置
                        </button>
                        <span className="perf-suggest">
                          {e.preset} 画质，{e.console === "series-x" ? "Series X" : "Series S"} 配置，{e.dlss === "off" ? "游戏自带超分" : `DLSS ${e.dlss}`}
                        </span>
                      </Card>
                      <div className="settings-two">
                        <Card title="说明">
                          <ul className="perf-notes">
                            {e.notes.map((n) => (
                              <li key={n}>{n}</li>
                            ))}
                          </ul>
                        </Card>
                        <Card title="参考配置实测">
                          <div className="perf-refs">
                            {e.references.map((r) => (
                              <div key={r.pc}>
                                <span>{r.pc}</span>
                                <b>{r.fps}</b>
                              </div>
                            ))}
                          </div>
                        </Card>
                      </div>
                    </>
                  )}
                </>
              )}

              {tab === "display" && (
                <>
                  <Card title="画质预设">
                    <div className="quality-grid">
                      {PRESETS.map((p) => (
                        <button key={p.id} aria-pressed={o.preset === p.id} onClick={() => onPreset(p.id)}>
                          <Gauge size={18} />
                          <strong>{p.title}</strong>
                          <small>{p.detail}</small>
                        </button>
                      ))}
                    </div>
                  </Card>
                  <Card title="分辨率与超分辨率">
                    <Row title="主机配置档案" hint="Series S 更流畅，Series X 画面更清晰。">
                      <Choice value={o.console} onChange={(v) => set({ console: v })} options={[{ value: "series-s", label: "Series S" }, { value: "series-x", label: "Series X" }]} />
                    </Row>
                    {o.console === "series-x" && (
                      <Row title="输出分辨率">
                        <Choice
                          value={o.resolution}
                          onChange={(v) => set({ resolution: v })}
                          options={[
                            { value: "1080to1440", label: "1080p 至 1440p" },
                            { value: "1440", label: "1440p" },
                            { value: "4k", label: "4K" },
                          ]}
                        />
                      </Row>
                    )}
                    <Row title="DLSS" hint={rtx ? "“质量”模式是画质与性能的最佳平衡。" : "需要 NVIDIA RTX 显卡。当前显卡将改用 AMD FSR 超分。"}>
                      <Choice
                        value={rtx ? o.dlss : "off"}
                        disabled={!rtx}
                        onChange={(v) => set({ dlss: v, frameGen: v === "off" ? "off" : o.frameGen })}
                        options={[
                          { value: "off", label: "关闭" },
                          { value: "dlaa", label: "DLAA" },
                          { value: "quality", label: "质量" },
                          { value: "balanced", label: "平衡" },
                          { value: "performance", label: "性能" },
                          { value: "ultraperformance", label: "超级性能（实验性，可能有 Bug）" },
                        ]}
                      />
                    </Row>
                    {(!rtx || o.dlss === "off") && (
                      <Row title="FSR 锐化" hint="仅在关闭 DLSS 时生效。">
                        <Range value={g.fsrSharpness} min={0} max={1} step={0.05} onChange={(v) => setG({ fsrSharpness: v })} format={(v) => v.toFixed(2)} />
                      </Row>
                    )}
                  </Card>
                  <Card title="帧率与补帧">
                    <Row
                      title="帧生成（补帧）"
                      hint={
                        !rtx
                          ? "AMD FSR 帧生成（2x）。"
                          : rtx30
                          ? "在 RTX 30 系显卡上，DLSS 补帧使用 Leila 自动配置的社区 Mod（实验性）；FSR 3 需要先开启 DLSS。"
                          : "DLSS 补帧需要 RTX 30 或更新显卡；FSR 3 需要先开启 DLSS。"
                      }
                    >
                      <Choice
                        value={o.frameGen}
                        disabled={rtx && o.dlss === "off"}
                        onChange={(v) => set({ frameGen: v })}
                        options={[
                          { value: "off", label: "关闭" },
                          { value: "dlss", label: "DLSS", disabled: !rtx || !(rtx40 || rtx30) },
                          { value: "fsr", label: "FSR" },
                        ]}
                      />
                    </Row>
                    {o.frameGen === "dlss" && (
                      <Row title="生成帧倍率" hint="3x 和 4x 需要 RTX 50 系显卡。">
                        <Choice value={o.frameGenX} onChange={(v) => set({ frameGenX: v })} options={[{ value: 2, label: "2x" }, { value: 3, label: "3x", disabled: !rtx50 }, { value: 4, label: "4x", disabled: !rtx50 }]} />
                      </Row>
                    )}
                    <Row title="帧率限制" hint="游戏本身最高运行在 30 FPS。">
                      <Choice value={o.fpsCap === 30 ? 30 : 0} onChange={(v) => set({ fpsCap: v })} options={[{ value: 30, label: "稳定 30 帧" }, { value: 0, label: "不限制" }]} />
                    </Row>
                  </Card>
                  <Card title="画面">
                    <Row title="亮度">
                      <Range value={g.gamma} min={0} max={30} step={1} onChange={(v) => setG({ gamma: v })} />
                    </Row>
                  </Card>
                  <Card title="窗口与控制">
                    <Toggle title="全屏模式" hint="无边框全屏显示。" checked={o.fullscreen} onChange={(v) => set({ fullscreen: v })} />
                    <Toggle
                      title="键鼠操作"
                      hint="无需手柄即可游玩，鼠标将锁定在窗口内。可在游戏内按 F1 → 按键绑定修改键位。"
                      checked={o.mouseKeyboard}
                      onChange={(v) => set({ mouseKeyboard: v })}
                    />
                    <Toggle
                      title="英文键盘布局"
                      hint="如果 Windows 已安装美式英语键盘，运行游戏时自动切换，避免输入法冲突。"
                      checked={o.englishKeyboard}
                      onChange={(v) => set({ englishKeyboard: v })}
                    />
                  </Card>
                </>
              )}

              {tab === "world" && (
                <Card title="世界细节">
                  <Row title="细节渲染距离" hint="对性能影响最大的选项。">
                    <Range value={g.detailDistance} min={0.3} max={1.2} step={0.05} onChange={(v) => setG({ detailDistance: v })} format={pct} />
                  </Row>
                  <Row title="草地密度">
                    <Range value={g.grass} min={0} max={1} step={0.05} onChange={(v) => setG({ grass: v })} format={pct} />
                  </Row>
                  <Row title="远处小物体剔除" hint="数值越高，隐藏的远处小物体越多。">
                    <Range value={g.smallObjects} min={0.5} max={3} step={0.1} onChange={(v) => setG({ smallObjects: v })} format={(v) => v.toFixed(1)} />
                  </Row>
                  <Row title="场景装饰物">
                    <Choice value={g.decorations} onChange={(v) => setG({ decorations: v })} options={[{ value: 0, label: "完整" }, { value: 1, label: "一半" }, { value: 2, label: "四分之一" }, { value: 3, label: "八分之一" }]} />
                  </Row>
                  <Row title="纹理清晰度" hint="越清晰占用显存越多。">
                    <Choice
                      value={g.textureSharpness}
                      onChange={(v) => setG({ textureSharpness: v })}
                      options={[
                        { value: 0, label: "普通" },
                        { value: -0.5, label: "清晰" },
                        { value: -1, label: "更清晰" },
                        { value: -1.5, label: "最高" },
                      ]}
                    />
                  </Row>
                  <Toggle title="树木曲面细分" checked={g.treeTessellation} onChange={(v) => setG({ treeTessellation: v })} />
                  <Toggle title="载具/物体损毁模型" checked={g.damageModels} onChange={(v) => setG({ damageModels: v })} />
                </Card>
              )}

              {tab === "light" && (
                <>
                  <Card title="雾效与光照">
                    <Row title="雾效与体积光">
                      <Choice value={g.fog} onChange={(v) => setG({ fog: v })} options={[{ value: "standard", label: "标准" }, { value: "high", label: "高" }]} />
                    </Row>
                    <Toggle title="水面光照" hint="关闭可略微提升帧率。" checked={o.waterLight} onChange={(v) => set({ waterLight: v })} />
                    <Toggle
                      title="光线追踪光照"
                      hint="游戏自带的光线追踪：实现真实的室内光照与阴影。会大幅降低帧率并额外占用约 3 GB 内存，仅推荐配备 32 GB 内存的高性能电脑开启。开启时“环境光”设置将不生效。"
                      checked={o.rayTracing}
                      onChange={(v) => set({ rayTracing: v })}
                    />
                    <Row title="环境光强度">
                      <Range value={o.ambient} min={0.4} max={1.4} step={0.05} onChange={(v) => set({ ambient: v })} format={(v) => v.toFixed(2)} />
                    </Row>
                    <Row title="环境光遮蔽（AO）采样数">
                      <Choice value={g.ambientOcclusion} onChange={(v) => setG({ ambientOcclusion: v })} options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
                    </Row>
                  </Card>
                  <Card title="阴影">
                    <Toggle title="长阴影" checked={g.longShadows} onChange={(v) => setG({ longShadows: v })} />
                    <Toggle title="粒子阴影" checked={g.particleShadows} onChange={(v) => setG({ particleShadows: v })} />
                    <Toggle title="染色阴影" checked={g.tintedShadows} onChange={(v) => setG({ tintedShadows: v })} />
                  </Card>
                  <Card title="反射">
                    <Row title="水面反射">
                      <Choice value={g.waterReflections} onChange={(v) => setG({ waterReflections: v })} options={[{ value: "lowest", label: "最低" }, { value: "low", label: "低" }, { value: "medium", label: "中" }, { value: "high", label: "高" }]} />
                    </Row>
                    <Toggle title="屏幕空间反射（SSR）" checked={g.screenReflections} onChange={(v) => setG({ screenReflections: v })} />
                  </Card>
                </>
              )}

              {tab === "effects" && (
                <Card title="后期处理">
                  <Toggle title="动态模糊" checked={g.motionBlur} onChange={(v) => setG({ motionBlur: v })} />
                  {g.motionBlur && (
                    <Row title="动态模糊强度">
                      <Range value={g.motionBlurStrength} min={0.2} max={1.5} step={0.1} onChange={(v) => setG({ motionBlurStrength: v })} format={(v) => v.toFixed(1)} />
                    </Row>
                  )}
                  <Toggle title="画面锐化" checked={g.sharpen} onChange={(v) => setG({ sharpen: v })} />
                  {g.sharpen && (
                    <Row title="锐化强度">
                      <Range value={g.sharpenStrength} min={0.1} max={2} step={0.1} onChange={(v) => setG({ sharpenStrength: v })} format={(v) => v.toFixed(1)} />
                    </Row>
                  )}
                </Card>
              )}

              {tab === "engine" && (
                <>
                  <Card title="稳定性">
                    <Toggle title="加载缓慢时不自动关闭" hint="配置较低的电脑建议开启。" checked={o.watchdogOff} onChange={(v) => set({ watchdogOff: v })} />
                  </Card>
                  <Card title="初始渲染管线">
                    <Toggle
                      title="提前编译渲染管线"
                      hint="使用 Leila 内置的管线清单，在首次游玩前提前编译游戏加载与运行所需的管线，让首次游玩更流畅。仅含名称和配置，着色器来自你自己的游戏文件。"
                      checked={o.starterPipelines === true}
                      onChange={(v) => set({ starterPipelines: v })}
                    />
                  </Card>
                  <Card title="修改器菜单">
                    <Toggle title="Leila 内置修改器菜单" hint="游戏内按 F4 打开；关闭后不会向游戏注入任何修改器内容。" checked={o.modMenu} onChange={(v) => set({ modMenu: v })} />
                  </Card>
                  <Card title="着色器与文件">
                    <button className="settings-link" onClick={onPreloadAgain}>
                      重新编译着色器 <RefreshCw size={15} />
                    </button>
                    <button className="settings-link" onClick={() => onOpen("install")}>
                      打开安装目录 <FolderOpen size={15} />
                    </button>
                    <button className="settings-link" onClick={() => onOpen("logs")}>
                      打开日志文件夹 <FolderOpen size={15} />
                    </button>
                  </Card>
                  <Card title="版本信息">
                    <Row title="引擎版本">
                      <strong>{view.engineVersion ?? "无"}</strong>
                    </Row>
                  </Card>
                </>
              )}

              {tab === "about" && (
                <>
                  <div className="about-brand panel">
                    <img src={logo} alt="Leila" className="brand-icon" />
                    <h3>
                      你的游戏文件。
                      <br />
                      <span className="sunset">你的电脑。</span>
                    </h3>
                    <p>由 tshado 制作。</p>
                    <span className="pill">LEILA 0.1</span>
                  </div>
                  <Card title="致谢名单">
                    <button className="settings-link" onClick={onCredits}>
                      查看致谢名单 <Info size={15} />
                    </button>
                  </Card>
                  <p className="muted about-fineprint">
                    Leila 不提供游戏本体或任何游戏文件。Rockstar Games 与 Take-Two Interactive 是 Grand Theft Auto 及所有相关商标的注册所有者。Leila 与其无任何隶属、认可或关联关系。
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}

function Spec({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="spec panel">
      <span className="spec-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>
          {label}
          {sub ? ` / ${sub}` : ""}
        </small>
      </div>
    </div>
  );
}
