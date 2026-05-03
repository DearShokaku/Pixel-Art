<template>
  <div class="layer-panel">
    <div class="panel-header">
      <h3>图层</h3>
      <div class="layer-actions">
        <button class="action-btn add" @click="$emit('addLayer')" title="添加图层">
          <span class="icon">+</span>
        </button>
        <button 
          class="action-btn delete" 
          @click="$emit('deleteLayer')" 
          :disabled="layers.length <= 1"
          title="删除当前图层"
        >
          <span class="icon">-</span>
        </button>
      </div>
    </div>
    
    <div class="layer-list">
      <div
        v-for="(layer, index) in reversedLayers"
        :key="layer.id"
        :class="['layer-item', { active: index === reversedCurrentIndex }]"
        @click="$emit('update:currentLayerIndex', layers.length - 1 - index)"
      >
        <div class="layer-preview">
          <div class="preview-box" :style="previewStyle(layer)">
            <img 
              v-if="layer.imageData" 
              :src="layer.imageData" 
              :style="{ opacity: layer.visible ? 1 : 0.3 }"
            />
          </div>
        </div>
        
        <div class="layer-info">
          <div class="layer-name-row">
            <input
              type="text"
              :value="layer.name"
              @input="$emit('renameLayer', layers.length - 1 - index, $event.target.value)"
              @click.stop
              class="layer-name-input"
            />
          </div>
          
          <div class="layer-controls">
            <button 
              class="control-btn"
              :class="{ active: layer.visible }"
              @click.stop="$emit('toggleLayerVisible', layers.length - 1 - index)"
              :title="layer.visible ? '隐藏图层' : '显示图层'"
            >
              {{ layer.visible ? '👁️' : '👁️‍🗨️' }}
            </button>
            
            <button 
              class="control-btn"
              @click.stop="$emit('moveLayerUp', layers.length - 1 - index)"
              :disabled="layers.length - 1 - index >= layers.length - 1"
              title="上移图层"
            >
              ↑
            </button>
            
            <button 
              class="control-btn"
              @click.stop="$emit('moveLayerDown', layers.length - 1 - index)"
              :disabled="layers.length - 1 - index <= 0"
              title="下移图层"
            >
              ↓
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="currentLayer" class="layer-settings">
      <h4>当前图层设置</h4>
      <div class="setting-group">
        <label>不透明度: {{ Math.round(currentLayer.opacity * 100) }}%</label>
        <input
          type="range"
          :value="currentLayer.opacity * 100"
          @input="$emit('updateLayerOpacity', currentLayerIndex, parseInt($event.target.value) / 100)"
          min="0"
          max="100"
          class="opacity-slider"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  layers: {
    type: Array,
    required: true
  },
  currentLayerIndex: {
    type: Number,
    required: true
  }
})

defineEmits([
  'update:currentLayerIndex',
  'addLayer',
  'deleteLayer',
  'renameLayer',
  'toggleLayerVisible',
  'moveLayerUp',
  'moveLayerDown',
  'updateLayerOpacity'
])

const reversedLayers = computed(() => [...props.layers].reverse())

const reversedCurrentIndex = computed(() => {
  return props.layers.length - 1 - props.currentLayerIndex
})

const currentLayer = computed(() => props.layers[props.currentLayerIndex])

const previewStyle = (layer) => ({
  opacity: layer.visible ? 1 : 0.3,
  backgroundImage: `
    linear-gradient(45deg, #333 25%, transparent 25%),
    linear-gradient(-45deg, #333 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #333 75%),
    linear-gradient(-45deg, transparent 75%, #333 75%)
  `,
  backgroundSize: '8px 8px',
  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px'
})
</script>

<style scoped>
.layer-panel {
  background-color: #2a2a4e;
  padding: 16px;
  border-radius: 8px;
  min-width: 280px;
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

h3 {
  font-size: 14px;
  color: #8888aa;
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.layer-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  padding: 0;
}

.action-btn.add {
  background-color: #3a5a3a;
  color: #9aff9a;
}

.action-btn.add:hover {
  background-color: #4a6a4a;
}

.action-btn.delete {
  background-color: #5a3a3a;
  color: #ff9a9a;
}

.action-btn.delete:hover:not(:disabled) {
  background-color: #6a4a4a;
}

.layer-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
  margin-bottom: 16px;
}

.layer-item {
  display: flex;
  gap: 12px;
  padding: 10px;
  background-color: #3a3a5e;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.layer-item:hover {
  background-color: #4a4a7e;
}

.layer-item.active {
  background-color: #4a4a7e;
  border-color: #7a7aae;
}

.layer-preview {
  flex-shrink: 0;
}

.preview-box {
  width: 50px;
  height: 50px;
  border-radius: 6px;
  overflow: hidden;
  position: relative;
  background-color: #2a2a4e;
}

.preview-box img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.layer-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.layer-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.layer-name-input {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  background-color: #2a2a4e;
  border: 1px solid #4a4a7e;
  border-radius: 4px;
  color: #eee;
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s ease;
}

.layer-name-input:focus {
  border-color: #7a7aae;
}

.layer-controls {
  display: flex;
  gap: 6px;
}

.control-btn {
  width: 28px;
  height: 28px;
  background-color: #2a2a4e;
  border: none;
  border-radius: 4px;
  color: #aaa;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.control-btn:hover:not(:disabled) {
  background-color: #5a5a9e;
  color: #fff;
}

.control-btn.active {
  background-color: #5a5a9e;
  color: #fff;
}

.layer-settings {
  border-top: 1px solid #3a3a5e;
  padding-top: 16px;
}

h4 {
  font-size: 12px;
  color: #9999bb;
  margin-bottom: 12px;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.setting-group label {
  font-size: 13px;
  color: #bbb;
}

.opacity-slider {
  width: 100%;
  height: 6px;
  background-color: #3a3a5e;
  border-radius: 3px;
  -webkit-appearance: none;
  appearance: none;
}

.opacity-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background-color: #7a7aae;
  border-radius: 50%;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.opacity-slider::-webkit-slider-thumb:hover {
  background-color: #9a9ace;
}
</style>
