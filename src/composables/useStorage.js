export function useLocalStorage(key, defaultValue) {
  const getStoredValue = () => {
    try {
      const stored = localStorage.getItem(key)
      if (stored) {
        return JSON.parse(stored)
      }
      return defaultValue
    } catch {
      return defaultValue
    }
  }

  const setStoredValue = (value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      console.error('存储失败:', e)
    }
  }

  const removeStoredValue = () => {
    localStorage.removeItem(key)
  }

  return {
    getStoredValue,
    setStoredValue,
    removeStoredValue
  }
}

export const STORAGE_KEYS = {
  LAYERS: 'pixel_art_layers',
  CANVAS_SIZE: 'pixel_art_canvas_size',
  CURRENT_TOOL: 'pixel_art_current_tool',
  PRIMARY_COLOR: 'pixel_art_primary_color',
  SECONDARY_COLOR: 'pixel_art_secondary_color',
  CURRENT_LAYER_INDEX: 'pixel_art_current_layer_index'
}
