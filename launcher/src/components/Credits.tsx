import { Dialog } from "./Dialog";
import { SocialLinks } from "./SocialLinks";

export function Credits({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="致谢名单" onClose={onClose}>
      <div className="dialog-body">
        <div>
          <span className="kicker">开发者</span>
          <h3 style={{ fontSize: 26, fontWeight: 650, letterSpacing: -0.8, marginTop: 8 }}>
            tshado<span className="accent">.</span>
          </h3>
          <p className="muted">Leila 是我基于多个开源仓库构建的个人作品，并会持续更新。</p>
        </div>
        <div className="build-row" style={{ width: "100%" }}>
          <div>
            <strong>The V engine</strong>
            <small>Leila 所基于的核心引擎。</small>
          </div>
        </div>
        <SocialLinks />
        <p className="muted about-fineprint">
          Leila 不提供游戏本体或任何游戏文件。Rockstar Games 与 Take-Two Interactive 是 Grand Theft Auto 及所有相关商标的注册所有者。Leila 与其无任何隶属、认可或关联关系。Leila 是基于 GNU GPL v3 协议发布的自由软件。
        </p>
      </div>
    </Dialog>
  );
}
