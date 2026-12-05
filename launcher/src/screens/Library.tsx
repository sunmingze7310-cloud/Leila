import { ArrowUpRight, FolderCog, FolderOpen, FolderPlus, HardDrive, ListChecks, MoreHorizontal, Play, Plus, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import logo from "../assets/logo.png";
import { GlowCard } from "../components/GlowCard";
import { SocialLinks } from "../components/SocialLinks";
import { Status, View } from "../lib/api";

const cover = Object.values(import.meta.glob<string>("../assets/local/cover.*", { eager: true, query: "?url", import: "default" }))[0];

export function Library({
  view,
  status,
  onPlay,
  onAddBuild,
  onDirectory,
  onPrerequisites,
  onCredits,
  onOpen,
}: {
  view: View;
  status: Status;
  onPlay: () => void;
  onAddBuild: () => void;
  onDirectory: () => void;
  onPrerequisites: () => void;
  onCredits: () => void;
  onOpen: (which: string) => void;
}) {
  const hasBuild = Boolean(view.config.gameDir);
  const busy = status.state === "running" || status.state === "preparing";
  const name = view.config.gameDir?.split(/[\\/]/).filter(Boolean).pop() ?? "";
  const [menu, setMenu] = useState(false);
  const act = (f: () => void) => {
    setMenu(false);
    f();
  };

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".shelf-menu-anchor")) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  return (
    <div className="page library-page">

      <div className="library-shelf">
        {hasBuild ? (
          <GlowCard className="shelf-item" beam>
            <div className="shelf-item-inner">
              <button className="shelf-art" disabled={busy} onClick={onPlay}>
                {cover ? <img src={cover} alt="" /> : <img className="shelf-art-logo" src={logo} alt="" />}
                <span className="shelf-art-shade" />
                {status.state === "running" ? (
                  <span className="shelf-art-state">
                    <span className="launch-dot" /> 运行中
                  </span>
                ) : status.state === "preparing" ? (
                  <span className="shelf-art-state">
                    <span className="launch-spinner" /> 准备中
                  </span>
                ) : (
                  <span className="shelf-art-play">
                    <Play size={20} fill="currentColor" />
                  </span>
                )}
              </button>
              <div className="shelf-info">
                <div className="shelf-title">
                  <h3 title={view.config.gameDir ?? undefined}>{name}</h3>
                  <p title={view.config.gameDir ?? undefined}>{view.config.gameDir}</p>
                </div>
                <div className="shelf-rule" />
                <ul className="shelf-facts">
                  <li>
                    <i className="ok" /> <span>状态</span> <b className="ok">已就绪</b>
                  </li>
                  <li>
                    <i /> <span>主程序</span> <b>game_scarlett_master.exe</b>
                  </li>
                  <li>
                    <i className={view.config.preloaded == null ? "warn" : "ok"} /> <span>着色器</span>
                    <b className={view.config.preloaded == null ? "warn" : "ok"}>{view.config.preloaded == null ? "首次启动时编译" : "已预加载"}</b>
                  </li>
                </ul>
                <div className="shelf-foot">
                  <div className="shelf-menu-anchor">
                    <button className={`shelf-dots ${menu ? "open" : ""}`} onClick={() => setMenu(!menu)} aria-label="游戏操作">
                      <MoreHorizontal size={16} />
                    </button>
                    <AnimatePresence>
                      {menu && (
                        <motion.div className="shelf-menu" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.12 }}>
                          <p>{name}</p>
                          <button onClick={() => act(() => onOpen("build"))}>
                            打开文件夹 <FolderOpen size={13} />
                          </button>
                          <button disabled={busy} onClick={() => act(onAddBuild)}>
                            更换游戏目录 <FolderPlus size={13} />
                          </button>
                          <button onClick={() => act(onPrerequisites)}>
                            检测此电脑 <ListChecks size={13} />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </GlowCard>
        ) : (
          <GlowCard className="shelf-item shelf-empty" beam onClick={onAddBuild}>
            <div className="shelf-empty-inner">
              <span className="shelf-plus">
                <Plus size={22} />
              </span>
              <h3>添加游戏文件</h3>
              <p>请选择包含 game_scarlett_master.exe 的文件夹。</p>
            </div>
          </GlowCard>
        )}
      </div>

      <div className="library-grid">
        <section className="library-tile">
          <HardDrive size={19} />
          <h3>安装目录</h3>
          <p>用于存放引擎、着色器和存档数据的位置。</p>
          <small title={view.config.installDir}>{view.config.installDir}</small>
          <div className="library-tile-actions">
            <button className="secondary-button" disabled={busy} onClick={onDirectory}>
              <FolderCog size={15} /> 更改
            </button>
            <button className="settings-link-inline" onClick={() => onOpen("install")}>
              打开 <ArrowUpRight size={13} />
            </button>
          </div>
        </section>

        <section className="library-tile">
          <ListChecks size={19} />
          <h3>运行环境</h3>
          <p>检测显卡驱动、运行库、内存与磁盘空间。</p>
          <div className="library-tile-actions">
            <button className="secondary-button" onClick={onPrerequisites}>
              <ListChecks size={15} /> 检测此电脑
            </button>
          </div>
        </section>

        <section className="library-tile">
          <Users size={19} />
          <h3>社区</h3>
          <p>最新动态、使用帮助与问题反馈。</p>
          <SocialLinks />
          <div className="library-tile-actions">
            <button className="settings-link-inline" onClick={onCredits}>
              致谢名单 <ArrowUpRight size={13} />
            </button>
          </div>
        </section>
      </div>

      <p className="muted about-fineprint library-fineprint">
        我们不提供游戏本体或任何游戏文件。Rockstar Games 是其注册商标所有者。Leila 与其无任何关联。
      </p>
    </div>
  );
}
