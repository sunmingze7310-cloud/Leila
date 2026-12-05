import { open } from "@tauri-apps/plugin-dialog";
import { FolderSearch } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Backdrop } from "./components/Backdrop";
import { ButtonEffects } from "./components/ButtonEffects";
import { Credits } from "./components/Credits";
import { Dialog } from "./components/Dialog";
import { Prerequisites } from "./components/Prerequisites";
import { Screen, SideRail } from "./components/SideRail";
import { TitleBar } from "./components/TitleBar";
import { api, onProgress, onStatus, Options, Progress, Report, Status, View } from "./lib/api";
import { Library } from "./screens/Library";
import { Play } from "./screens/Play";
import { Settings } from "./screens/Settings";

export default function App() {
  const [view, setView] = useState<View | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [screen, setScreen] = useState<Screen>("play");
  const [status, setStatus] = useState<Status>({ state: "idle", message: "已就绪" });
  const [focused, setFocused] = useState(() => document.hasFocus());
  useEffect(() => {
    const on = () => setFocused(true);
    const off = () => setFocused(false);
    window.addEventListener("focus", on);
    window.addEventListener("blur", off);
    return () => {
      window.removeEventListener("focus", on);
      window.removeEventListener("blur", off);
    };
  }, []);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [addBuild, setAddBuild] = useState(false);
  const [buildError, setBuildError] = useState("");
  const [prereqs, setPrereqs] = useState(false);
  const [credits, setCredits] = useState(false);
  const [notice, setNotice] = useState("");
  const saveTimer = useRef<number | undefined>(undefined);

  const refresh = useCallback(() => api.state().then(setView), []);

  useEffect(() => {
    refresh();
    api.report().then(setReport);
    const offs = [
      onProgress(setProgress),
      onStatus((s) => {
        setStatus(s);
        if (s.state === "idle" || s.state === "error") {
          setProgress(null);
          refresh();
        }
      }),
    ];
    const block = (e: MouseEvent) => e.preventDefault();
    document.addEventListener("contextmenu", block, true);
    return () => {
      offs.forEach((p) => p.then((off) => off()));
      document.removeEventListener("contextmenu", block, true);
    };
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const changeOptions = (options: Options) => {
    if (!view) return;
    setView({ ...view, config: { ...view.config, options } });
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      api.saveOptions(options).then(setView).catch((e) => setNotice(String(e)));
    }, 350);
  };

  const pickBuild = async () => {
    setBuildError("");
    const dir = await open({ directory: true, title: "请选择包含游戏文件和 exe 主程序的文件夹" });
    if (typeof dir !== "string") return;
    try {
      setView(await api.setGameDir(dir));
      setAddBuild(false);
      setNotice("游戏文件已添加，现在可以启动了。");
    } catch (e) {
      setBuildError(String(e));
    }
  };

  const pickDirectory = async () => {
    const dir = await open({ directory: true, title: "选择 Leila 存放引擎、着色器和游戏数据的目录" });
    if (typeof dir !== "string") return;
    try {
      const v = await api.setInstallDir(dir);
      setView(v);
      setNotice(`Leila 安装目录已更改为 ${v.config.installDir}`);
    } catch (e) {
      setNotice(String(e));
    }
  };

  const [starterAsk, setStarterAsk] = useState<null | "launch" | "build">(null);

  const answerStarter = async (yes: boolean) => {
    const then = starterAsk;
    setStarterAsk(null);
    if (!view) return;
    window.clearTimeout(saveTimer.current);
    setView(await api.saveOptions({ ...view.config.options, starterPipelines: yes }));
    if (then === "launch") void startLaunch();
    if (then === "build") void startBuild();
  };

  const launch = async () => {
    if (view && view.config.options.starterPipelines == null) return setStarterAsk("launch");
    await startLaunch();
  };

  const buildShaders = async () => {
    if (view && view.config.options.starterPipelines == null) return setStarterAsk("build");
    await startBuild();
  };

  const startLaunch = async () => {
    setStatus({ state: "preparing", message: "准备中" });
    setProgress({ stage: "start", label: "准备中", detail: "", current: 0, total: 0 });
    try {
      await api.launch();
    } catch (e) {
      setStatus({ state: "error", message: String(e) });
    }
  };

  const startBuild = async () => {
    setStatus({ state: "preparing", message: "正在编译着色器" });
    setProgress({ stage: "start", label: "正在编译着色器", detail: "", current: 0, total: 0 });
    try {
      await api.buildShaders();
    } catch (e) {
      setStatus({ state: "error", message: String(e) });
    }
  };

  const applyPreset = async (name: string) => {
    if (!view) return;
    const graphics = await api.preset(name);
    const o = view.config.options;
    const max = name === "max" ? { console: "series-s", dlss: o.dlss === "off" ? "off" : "ultraperformance", frameGen: "off", rayTracing: false, waterLight: false } : o.dlss === "ultraperformance" ? { dlss: "performance" } : {};
    changeOptions({ ...o, preset: name, graphics, ...max });
  };

  const applyRecommended = async () => {
    changeOptions(await api.recommended());
    setNotice("已应用推荐设置");
  };

  return (
    <MotionConfig reducedMotion="never">
      <div className="relative flex h-screen select-none flex-col overflow-hidden text-[var(--fg)]">
        <Backdrop still={status.state === "running" || !focused} />
        <ButtonEffects />
        <TitleBar />
        <div className="relative z-10 flex min-h-0 flex-1">
          <SideRail screen={screen} navigate={setScreen} version={view?.appVersion} />
          <main className="relative flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div key={screen} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: "easeInOut" }} className="screen-stage">
                {view &&
                  (screen === "play" ? (
                    <Play
                      view={view}
                      report={report}
                      onOptions={changeOptions}
                      onPreset={(n) => void applyPreset(n)}
                      status={status}
                      progress={progress}
                      onLibrary={() => setScreen("library")}
                      onSettings={() => setScreen("settings")}
                      onPrerequisites={() => setPrereqs(true)}
                      onLaunch={() => void launch()}
                      onBuildShaders={() => void buildShaders()}
                      onStop={() => void api.stop()}
                    />
                  ) : screen === "library" ? (
                    <Library
                      view={view}
                      status={status}
                      onPlay={() => {
                        setScreen("play");
                        void launch();
                      }}
                      onAddBuild={() => setAddBuild(true)}
                      onDirectory={() => void pickDirectory()}
                      onPrerequisites={() => setPrereqs(true)}
                      onCredits={() => setCredits(true)}
                      onOpen={(w) => void api.openFolder(w).catch((e) => setNotice(String(e)))}
                    />
                  ) : (
                    <Settings
                      view={view}
                      report={report}
                      onChange={changeOptions}
                      onPreset={(n) => void applyPreset(n)}
                      onRecommended={() => void applyRecommended()}
                      onPreloadAgain={() => void api.preloadAgain().then(setView).then(() => setNotice("将在下次启动时重新预加载着色器"))}
                      onOpen={(w) => void api.openFolder(w).catch((e) => setNotice(String(e)))}
                      onCredits={() => setCredits(true)}
                    />
                  ))}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {addBuild && (
          <Dialog title="添加游戏文件" onClose={() => setAddBuild(false)}>
            <div className="dialog-body">
              <p>请选择包含 game_scarlett_master.exe 的文件夹。</p>
              <div className="folder-guide">{"你的游戏文件夹 /   <- 选择这个文件夹\n  game_scarlett_master.exe\n  其余游戏文件"}</div>
              <p className="muted">Leila 不包含游戏本体，请使用你自己的游戏文件。</p>
              {buildError && <p className="inline-notice error">{buildError}</p>}
              <button className="primary-button" onClick={() => void pickBuild()}>
                <FolderSearch size={15} /> 选择文件夹
              </button>
            </div>
          </Dialog>
        )}

        {prereqs && (
          <Prerequisites
            progress={progress}
            onClose={() => {
              setPrereqs(false);
              refresh();
            }}
          />
        )}
        {credits && <Credits onClose={() => setCredits(false)} />}
        {starterAsk && (
          <Dialog title="是否提前编译渲染管线？" onClose={() => setStarterAsk(null)}>
            <div className="dialog-body">
              <p>
                如果不开启此项，首次游玩时游戏会边玩边编译：可能出现卡顿、物体缺失或灰模，直到下次启动才会改善。
              </p>
              <p>
                Leila 内置了游戏加载与游玩所需的管线清单。开启后会在首次启动前提前编译，让第一次游玩就非常流畅。清单仅包含名称和配置，不含任何游戏文件；着色器均来自你自己的游戏副本。
              </p>
              <p className="muted">首次预加载会多花约 10~15 分钟（仅此一次）。之后可在“设置 → 引擎设置”中随时更改。</p>
              <div className="flex gap-2">
                <button className="primary-button" onClick={() => void answerStarter(true)}>
                  是的，提前编译
                </button>
                <button className="secondary-button" onClick={() => void answerStarter(false)}>
                  暂不需要
                </button>
              </div>
            </div>
          </Dialog>
        )}

        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="panel fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4 py-2.5 text-[12px]"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
