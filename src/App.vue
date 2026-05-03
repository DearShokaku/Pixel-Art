<template>
  <div class="app">
    <header class="app-header">
      <h1>🎨 像素画绘制工具</h1>
      <div class="header-info">
        <span class="size-info">{{ canvasSize }}x{{ canvasSize }}</span>
        <span class="layer-info">图层: {{ layers.length }}</span>
      </div>
    </header>

    <main class="app-main">
      <aside class="sidebar left">
        <Toolbar
          v-model:currentTool="currentTool"
          v-model:primaryColor="primaryColor"
          v-model:secondaryColor="secondaryColor"
          v-model:canvasSize="canvasSize"
          v-model:pixelSize="pixelSize"
          v-model:showGrid="showGrid"
          v-model:showPreview="showPreview"
          @clearCanvas="clearCanvas"
          @resetToDefault="resetToDefault"
        />
      </aside>

      <section class="canvas-area">
        <PixelCanvas
          v-if="!isResizing"
          :canvasSize="canvasSize"
          :pixelSize="pixelSize"
          :layers="layers"
          :currentLayerIndex="currentLayerIndex"
          :currentTool="currentTool"
          :primaryColor="primaryColor"
          :secondaryColor="secondaryColor"
          :showGrid="showGrid"
          :showPreview="showPreview"
          @colorPicked="handleColorPicked"
          @layerDataUpdated="handleLayerDataUpdated"
          @mousedown="handleCanvasMouseDown"
          @mousemove="handleCanvasMouseMove"
          @mouseup="handleCanvasMouseUp"
          @mouseleave="handleCanvasMouseUp"
        />
        <div v-else class="resizing-placeholder">
          <p>调整画布尺寸中...</p>
        </div>
      </section>

      <aside class="sidebar right">
        <LayerPanel
          v-model:currentLayerIndex="currentLayerIndex"
          :layers="layers"
          @addLayer="addLayer"
          @deleteLayer="deleteLayer"
          @renameLayer="renameLayer"
          @toggleLayerVisible="toggleLayerVisible"
          @moveLayerUp="moveLayerUp"
          @moveLayerDown="moveLayerDown"
          @updateLayerOpacity="updateLayerOpacity"
        />
        
        <div class="sidebar-divider"></div>
        
        <ExportPanel
          :layers="layers"
          :canvasSize="canvasSize"
          @exporting="handleExporting"
        />
      </aside>
    </main>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, nextTick } from 'vue'
import Toolbar from './components/Toolbar.vue'
import LayerPanel from './components/LayerPanel.vue'
import ExportPanel from './components/ExportPanel.vue'
import PixelCanvas from './components/PixelCanvas.vue'
import { useLocalStorage, STORAGE_KEYS } from './composables/useStorage'

const currentTool = ref('pencil')
const primaryColor = ref('#000000')
const secondaryColor = ref('#ffffff')
const canvasSize = ref(32)
const pixelSize = ref(20)
const showGrid = ref(true)
const showPreview = ref(false)
const currentLayerIndex = ref(0)
const layers = ref([])
const isResizing = ref(false)
const layerCounter = ref(1)

const storage = {
  layers: useLocalStorage(STORAGE_KEYS.LAYERS, null),
  canvasSize: useLocalStorage(STORAGE_KEYS.CANVAS_SIZE, 32),
  currentTool: useLocalStorage(STORAGE_KEYS.CURRENT_TOOL, 'pencil'),
  primaryColor: useLocalStorage(STORAGE_KEYS.PRIMARY_COLOR, '#000000'),
  secondaryColor: useLocalStorage(STORAGE_KEYS.SECONDARY_COLOR, '#ffffff'),
  currentLayerIndex: useLocalStorage(STORAGE_KEYS.CURRENT_LAYER_INDEX, 0)
}

const generateLayerId = () => `layer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

const createNewLayer = (name = null) => {
  return {
    id: generateLayerId(),
    name: name || `图层 ${layerCounter.value++}`,
    visible: true,
    opacity: 1,
    imageData: null
  }
}

const initializeLayers = () => {
  const savedLayers = storage.layers.getStoredValue()
  if (savedLayers && Array.isArray(savedLayers) && savedLayers.length > 0) {
    layers.value = savedLayers
    const maxNum = Math.max(0, ...savedLayers.map(l => {
      const match = l.name.match(/图层 (\d+)/)
      return match ? parseInt(match[1]) : 0
    }))
    layerCounter.value = maxNum + 1
  } else {
    layers.value = [createNewLayer('背景')]
  }
}

const loadFromStorage = () => {
  currentTool.value = storage.currentTool.getStoredValue()
  primaryColor.value = storage.primaryColor.getStoredValue()
  secondaryColor.value = storage.secondaryColor.getStoredValue()
  canvasSize.value = storage.canvasSize.getStoredValue()
  
  initializeLayers()
  
  const savedIndex = storage.currentLayerIndex.getStoredValue()
  if (savedIndex >= 0 && savedIndex < layers.value.length) {
    currentLayerIndex.value = savedIndex
  } else {
    currentLayerIndex.value = 0
  }
}

const saveToStorage = () => {
  storage.layers.setStoredValue(layers.value)
  storage.canvasSize.setStoredValue(canvasSize.value)
  storage.currentTool.setStoredValue(currentTool.value)
  storage.primaryColor.setStoredValue(primaryColor.value)
  storage.secondaryColor.setStoredValue(secondaryColor.value)
  storage.currentLayerIndex.setStoredValue(currentLayerIndex.value)
}

const addLayer = () => {
  layers.value.push(createNewLayer())
  currentLayerIndex.value = layers.value.length - 1
  saveToStorage()
}

const deleteLayer = () => {
  if (layers.value.length <= 1) return
  
  layers.value.splice(currentLayerIndex.value, 1)
  
  if (currentLayerIndex.value >= layers.value.length) {
    currentLayerIndex.value = layers.value.length - 1
  }
  
  saveToStorage()
}

const renameLayer = (index, name) => {
  if (layers.value[index]) {
    layers.value[index].name = name
    saveToStorage()
  }
}

const toggleLayerVisible = (index) => {
  if (layers.value[index]) {
    layers.value[index].visible = !layers.value[index].visible
    saveToStorage()
  }
}

const moveLayerUp = (index) => {
  if (index >= layers.value.length - 1) return
  
  const temp = layers.value[index]
  layers.value[index] = layers.value[index + 1]
  layers.value[index + 1] = temp
  
  if (currentLayerIndex.value === index) {
    currentLayerIndex.value = index + 1
  } else if (currentLayerIndex.value === index + 1) {
    currentLayerIndex.value = index
  }
  
  saveToStorage()
}

const moveLayerDown = (index) => {
  if (index <= 0) return
  
  const temp = layers.value[index]
  layers.value[index] = layers.value[index - 1]
  layers.value[index - 1] = temp
  
  if (currentLayerIndex.value === index) {
    currentLayerIndex.value = index - 1
  } else if (currentLayerIndex.value === index - 1) {
    currentLayerIndex.value = index
  }
  
  saveToStorage()
}

const updateLayerOpacity = (index, opacity) => {
  if (layers.value[index]) {
    layers.value[index].opacity = opacity
    saveToStorage()
  }
}

const handleColorPicked = (color) => {
  primaryColor.value = color
}

const handleLayerDataUpdated = (dataUrl) => {
  if (layers.value[currentLayerIndex.value]) {
    layers.value[currentLayerIndex.value].imageData = dataUrl
    saveToStorage()
  }
}

const handleCanvasMouseDown = (e) => {
  emitCanvasEvent('mousedown', e)
}

const handleCanvasMouseMove = (e) => {
  emitCanvasEvent('mousemove', e)
}

const handleCanvasMouseUp = (e) => {
  emitCanvasEvent('mouseup', e)
}

const emitCanvasEvent = (type, e) => {
  const canvas = document.querySelector('.layer-canvas')
  if (canvas) {
    const event = new MouseEvent(type, {
      clientX: e.clientX,
      clientY: e.clientY,
      bubbles: true
    })
    canvas.dispatchEvent(event)
  }
}

const clearCanvas = () => {
  if (confirm('确定要清空所有图层吗？此操作不可撤销。')) {
    layers.value.forEach(layer => {
      layer.imageData = null
    })
    saveToStorage()
    nextTick(() => {
      isResizing.value = true
      nextTick(() => {
        isResizing.value = false
      })
    })
  }
}

const resetToDefault = () => {
  if (confirm('确定要重置到默认设置吗？所有绘制内容将被清除。')) {
    currentTool.value = 'pencil'
    primaryColor.value = '#000000'
    secondaryColor.value = '#ffffff'
    canvasSize.value = 32
    pixelSize.value = 20
    showGrid.value = true
    showPreview.value = false
    currentLayerIndex.value = 0
    layerCounter.value = 1
    layers.value = [createNewLayer('背景')]
    
    Object.values(storage).forEach(s => s.removeStoredValue())
    
    saveToStorage()
    
    nextTick(() => {
      isResizing.value = true
      nextTick(() => {
        isResizing.value = false
      })
    })
  }
}

const handleExporting = (isExporting) => {
  if (isExporting) {
    saveToStorage()
  }
}

watch(() => canvasSize.value, (newSize, oldSize) => {
  if (newSize !== oldSize) {
    if (confirm(`更改画布尺寸将清除所有图层内容。确定要更改为 ${newSize}x${newSize} 吗？`)) {
      isResizing.value = true
      layers.value.forEach(layer => {
        layer.imageData = null
      })
      nextTick(() => {
        isResizing.value = false
      })
      saveToStorage()
    } else {
      canvasSize.value = oldSize
    }
  }
}, { immediate: false })

watch([
  () => currentTool.value,
  () => primaryColor.value,
  () => secondaryColor.value,
  () => currentLayerIndex.value
], () => {
  saveToStorage()
}, { deep: true })

onMounted(() => {
  loadFromStorage()
})
</script>

<style scoped>
.app {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #1a1a2e;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background-color: #2a2a4e;
  border-bottom: 1px solid #3a3a5e;
}

.app-header h1 {
  font-size: 24px;
  font-weight: 700;
  color: #fff;
  margin: 0;
}

.header-info {
  display: flex;
  gap: 20px;
  font-size: 14px;
  color: #aaa;
}

.size-info,
.layer-info {
  padding: 6px 12px;
  background-color: #3a3a5e;
  border-radius: 20px;
}

.app-main {
  display: flex;
  flex: 1;
  padding: 20px;
  gap: 20px;
  overflow: hidden;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  flex-shrink: 0;
}

.sidebar.right {
  max-height: calc(100vh - 120px);
}

.sidebar-divider {
  height: 1px;
  background-color: #3a3a5e;
  margin: 0 16px;
}

.canvas-area {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow: auto;
  min-width: 0;
}

.resizing-placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
  background-color: #2a2a4e;
  border-radius: 8px;
  color: #888;
}

@media (max-width: 1200px) {
  .app-main {
    flex-wrap: wrap;
  }
  
  .sidebar.left {
    order: 1;
  }
  
  .canvas-area {
    order: 3;
    width: 100%;
  }
  
  .sidebar.right {
    order: 2;
    flex-direction: row;
  }
}
</style>
