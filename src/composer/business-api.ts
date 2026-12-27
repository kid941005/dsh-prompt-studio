/** 独立输入框增强插件独占的 Host HTTP 命名空间（与 dsh-codex-ui 隔离，可并行安装）。 */
export const INPUT_ENHANCE_API_BASE = '/api/dsh-input-enhance'

/** 客户端与 Host 共用的端点表。 */
export const INPUT_ENHANCE_API_ENDPOINTS = Object.freeze({
  composer: `${INPUT_ENHANCE_API_BASE}/composer`,
  composerModels: `${INPUT_ENHANCE_API_BASE}/composer/models`,
  composerPrediction: `${INPUT_ENHANCE_API_BASE}/composer/prediction`,
  composerPredictionStream: `${INPUT_ENHANCE_API_BASE}/composer/prediction/stream`,
})
