<template>
  <div class="toolbar">
    <div class="tool-section">
      <h3>绘图工具</h3>
      <div class="tool-buttons">
        <button
          v-for="tool in tools"
          :key="tool.id"
          :class="['tool-btn', { active: currentTool === tool.id }]"
          @click="$emit('update:currentTool', tool.id)"
          :title="tool.name"
        >
          <span class="tool-icon">{{ tool.icon }}</span>
          <span class="tool-name">{{ tool.name }}</span>
        </button>
      </div>
    </div>

    <div class="color-section">
      <h3>颜色</h3>
      <div class="color-pickers">
        <div class="color-item">
          <label>前景色</label>
          <div class="color-box-wrapper">
            <div class="color-box" :style="{ backgroundColor: primaryColor }"></div>
            <input
              type="color"
              :value="hexColor(primaryColor)"
              @input="$emit('update:primaryColor', $event.target.value)"
              class="color-input"
            />
          </div>
        </div>
        <button class="swap-btn" @click="swapColors" title="交换颜色">⇄</button>
        <div class="color-item">
          <label>背景色</label>
          <div class="color-box-wrapper">
            <div class="color-box" :style="{ backgroundColor: secondaryColor }"></div>
            <input
              type="color"
              :value="hexColor(secondaryColor)"
              @input="$emit('update:secondaryColor', $event.target.value)"
              class="color-input"
            />
          </div>
        </div>
      </div>
      
      <div class="color-palette" v-if="showPalette">
        <h4>常用颜色</h4>
        <div class="palette-grid">
          <button
            v-for="color in colorPalette"
            :key="color"
            class="palette-color"
            :style="{ backgroundColor: color }"
            @click="$emit('update:primaryColor', color)"
          ></button>
        </div>
      </div>
    </div>

    <div class="canvas-settings">
      <h3>画布设置</h3>
      <div class="setting-group">
        <label>画布尺寸</label>
        <select
          :value="canvasSize"
          @change="$emit('update:canvasSize', parseInt($event.target.value))"
          class="size-select"
        >
          <option :value="8">8 x 8</option>
          <option :value="16">16 x 16</option>
          <option :value="32">32 x 32</option>
          <option :value="64">64 x 64</option>
          <option :value="128">128 x 128</option>
          <option :value="256">256 x 256</option>
        </select>
      </div>
      
      <div class="setting-group">
        <label>像素大小: {{ pixelSize }}px</label>
        <input
          type="range"
          :value="pixelSize"
          @input="$emit('update:pixelSize', parseInt($event.target.value))"
          min="5"
          max="50"
          class="size-slider"
        />
      </div>

      <div class="setting-group checkboxes">
        <label class="checkbox-label">
          <input
            type="checkbox"
            :checked="showGrid"
            @change="$emit('update:showGrid', $event.target.checked)"
          />
          显示网格
        </label>
        <label class="checkbox-label">
          <input
            type="checkbox"
            :checked="showPreview"
            @change="$emit('update:showPreview', $event.target.checked)"
          />
          显示预览
        </label>
        <label class="checkbox-label">
          <input
            type="checkbox"
            :checked="showPalette"
            v-model="showPalette"
          />
          显示调色板
        </label>
      </div>
    </div>

    <div class="actions-section">
      <h3>操作</h3>
      <div class="action-buttons">
        <button class="action-btn" @click="$emit('clearCanvas')">清空画布</button>
        <button class="action-btn" @click="$emit('resetToDefault')">重置默认</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  currentTool: {
    type: String,
    default: 'pencil'
  },
  primaryColor: {
    type: String,
    default: '#000000'
  },
  secondaryColor: {
    type: String,
    default: '#ffffff'
  },
  canvasSize: {
    type: Number,
    default: 32
  },
  pixelSize: {
    type: Number,
    default: 20
  },
  showGrid: {
    type: Boolean,
    default: true
  },
  showPreview: {
    type: Boolean,
    default: false
  }
})

defineEmits([
  'update:currentTool',
  'update:primaryColor',
  'update:secondaryColor',
  'update:canvasSize',
  'update:pixelSize',
  'update:showGrid',
  'update:showPreview',
  'clearCanvas',
  'resetToDefault'
])

const showPalette = ref(true)

const tools = [
  { id: 'pencil', name: '铅笔', icon: '✏️' },
  { id: 'eraser', name: '橡皮擦', icon: '🧹' },
  { id: 'bucket', name: '油漆桶', icon: '🪣' },
  { id: 'eyedropper', name: '拾色器', icon: '💉' }
]

const colorPalette = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff',
  '#9900ff', '#ff00ff', '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3',
  '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc', '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599',
  '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd', '#cc4125', '#e06666',
  '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6',
  '#674ea7', '#a64d79', '#85200c', '#990000', '#b45f06', '#bf9000', '#38761d', '#134f5c',
  '#1155cc', '#0b5394', '#351c75', '#741b47', '#5c0000', '#660000', '#783f04', '#7f6000',
  '#274e13', '#0c343d', '#1c4587', '#073763', '#20124d', '#4c1130'
]

const hexColor = (color) => {
  if (color.startsWith('#')) return color
  
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (match) {
    const r = parseInt(match[1]).toString(16).padStart(2, '0')
    const g = parseInt(match[2]).toString(16).padStart(2, '0')
    const b = parseInt(match[3]).toString(16).padStart(2, '0')
    return `#${r}${g}${b}`
  }
  return '#000000'
}

const swapColors = () => {
  const temp = props.primaryColor
  emit('update:primaryColor', props.secondaryColor)
  emit('update:secondaryColor', temp)
}
</script>

<style scoped>
.toolbar {
  background-color: #2a2a4e;
  padding: 16px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 280px;
  max-height: calc(100vh - 40px);
  overflow-y: auto;
}

.tool-section,
.color-section,
.canvas-settings,
.actions-section {
  border-bottom: 1px solid #3a3a5e;
  padding-bottom: 16px;
}

.tool-section:last-child,
.color-section:last-child,
.canvas-settings:last-child,
.actions-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

h3 {
  font-size: 14px;
  color: #8888aa;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

h4 {
  font-size: 12px;
  color: #9999bb;
  margin-bottom: 8px;
}

.tool-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.tool-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  background-color: #3a3a5e;
  border: 2px solid transparent;
  border-radius: 8px;
  color: #eee;
  font-size: 12px;
  transition: all 0.2s ease;
}

.tool-btn:hover {
  background-color: #4a4a7e;
}

.tool-btn.active {
  background-color: #5a5a9e;
  border-color: #7a7aae;
}

.tool-icon {
  font-size: 24px;
}

.tool-name {
  font-size: 11px;
}

.color-pickers {
  display: flex;
  align-items: center;
  gap: 16px;
  justify-content: center;
}

.color-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.color-item label {
  font-size: 12px;
  color: #aaa;
}

.color-box-wrapper {
  position: relative;
  width: 50px;
  height: 50px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.color-box {
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(45deg, #333 25%, transparent 25%),
    linear-gradient(-45deg, #333 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #333 75%),
    linear-gradient(-45deg, transparent 75%, #333 75%);
  background-size: 10px 10px;
  background-position: 0 0, 0 5px, 5px -5px, -5px 0px;
}

.color-box::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: inherit;
}

.color-input {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.swap-btn {
  width: 36px;
  height: 36px;
  background-color: #3a3a5e;
  border-radius: 50%;
  color: #aaa;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
}

.swap-btn:hover {
  background-color: #4a4a7e;
  color: #fff;
}

.color-palette {
  margin-top: 16px;
}

.palette-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
}

.palette-color {
  width: 24px;
  height: 24px;
  border: 2px solid transparent;
  border-radius: 4px;
  padding: 0;
}

.palette-color:hover {
  border-color: #fff;
  transform: scale(1.1);
}

.setting-group {
  margin-bottom: 12px;
}

.setting-group label {
  display: block;
  font-size: 13px;
  color: #bbb;
  margin-bottom: 6px;
}

.size-select {
  width: 100%;
  padding: 8px 12px;
  background-color: #3a3a5e;
  border: 1px solid #4a4a7e;
  border-radius: 6px;
  color: #eee;
  font-size: 14px;
  cursor: pointer;
}

.size-select:focus {
  outline: none;
  border-color: #6a6a9e;
}

.size-slider {
  width: 100%;
  height: 6px;
  background-color: #3a3a5e;
  border-radius: 3px;
  -webkit-appearance: none;
  appearance: none;
}

.size-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background-color: #7a7aae;
  border-radius: 50%;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.size-slider::-webkit-slider-thumb:hover {
  background-color: #9a9ace;
}

.checkboxes {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #bbb;
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #7a7aae;
  cursor: pointer;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  padding: 10px 16px;
  background-color: #3a3a5e;
  border: none;
  border-radius: 6px;
  color: #eee;
  font-size: 13px;
  text-align: center;
}

.action-btn:hover {
  background-color: #4a4a7e;
}

.action-btn:first-child {
  background-color: #8b3a3a;
}

.action-btn:first-child:hover {
  background-color: #9b4a4a;
}
</style>
