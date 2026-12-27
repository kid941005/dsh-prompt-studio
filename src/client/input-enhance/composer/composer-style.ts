/**
 * 输入框增强在新建页（hero）所需的布局与宽度映射样式。
 *
 * 拖拽手柄只写插件私有变量 `--die-hero-chat-width`；这里在「新建页 + 已接管宽度」时把它映射到
 * 宿主正文的 `--dsh-chat-user-width`（!important 用于压过宿主 0.2.3 行内发布的值）。
 * 离开新建页相位或插件停用移除标记/样式后，宿主原生布局与行内宽度自动恢复。
 * 前半部分沿用 dsh-codex-ui 的新建页输入区布局，使拖柄与输入框居中对齐。
 */
export const COMPOSER_ENHANCE_STYLE = `
[data-phase=hero]:has([data-conversation-scroll]){container:die-new-conversation / inline-size}
[data-phase=hero] [class*="_body"]{--dsh-chat-user-width:inherit}
/* 必须 !important：0.2.3 宿主在新建页也会把偏好行内发布到正文节点（--dsh-chat-user-width），
   普通作者规则压不过行内声明，映射会变成死代码（拖了没反应）。important 只在「新建页 + 插件已接管宽度」
   时生效，离开相位或注销时标记被移除，行内发布重新接管。 */
[data-die-hero-width][data-phase=hero] [class*="_body"]{--dsh-chat-user-width:var(--die-hero-chat-width)!important}
[data-phase=hero] [data-conversation-scroll][class]{--dsh-composer-side-clearance:16px;justify-content:flex-start;scrollbar-gutter:stable both-edges}
[data-phase=hero] [data-composer-seat]{flex:1 0 auto;min-height:100%}
[data-phase=hero] [data-composer-seat]>:has([class*="_composerHero"]){display:flex;flex:1;flex-direction:column}
[data-phase=hero] [class*="_composerHero"]{box-sizing:border-box;flex:1;width:100%;max-width:none;min-width:0;margin-inline:auto;gap:0;padding-bottom:32px}
[data-phase=hero] [class*="_composerHero"]>:first-child{box-sizing:border-box;flex:1;width:100%;max-width:768px;align-self:center;height:auto;min-height:340px;align-items:center;padding:32px 28px}
[data-phase=hero] [class*="_composerHero"]>:first-child>[class$="_stack"]{width:100%;max-width:none;min-width:0;align-items:center;gap:32px}
[data-phase=hero] [class*="_composerHero"] [class$="_headline"]{grid-template-columns:46px auto auto;font-size:34px;line-height:44px}
[data-phase=hero] [class*="_composerHero"] [class$="_fishHitbox"]{width:46px;height:46px}
[data-phase=hero] [class*="_composerHero"] [class$="_fishHitbox"]>svg{width:46px;height:auto}
@container die-new-conversation (width < 640px){
  [data-phase=hero] [class*="_composerHero"]>:first-child{padding:32px 24px;min-height:420px}
}
[data-conversation-scroll]{--dsh-composer-card-max-width:calc(var(--dsh-chat-content-width) + 32px);--dsh-composer-side-clearance:24px}
`
