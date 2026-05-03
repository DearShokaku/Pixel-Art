<template>
  <div class="export-panel">
    <h3>导出</h3>
    
    <div class="export-section">
      <h4>导出为PNG</h4>
      <div class="export-options">
        <div class="option-group">
          <label>导出尺寸: {{ exportScale }}x</label>
          <input
            type="range"
            v-model="exportScale"
            min="1"
            max="10"
            class="scale-slider"
          />
        </div>
        <button class="export-btn png" @click="exportPNG">
          下载PNG
        </button>
      </div>
    </div>

    <div class="export-section">
      <h4>导出为GIF动图</h4>
      <div class="export-options">
        <div class="option-group">
          <label>帧延迟: {{ gifDelay }}ms</label>
          <input
            type="range"
            v-model="gifDelay"
            min="100"
            max="2000"
            step="100"
            class="delay-slider"
          />
        </div>
        <div class="option-group">
          <label class="checkbox-label">
            <input type="checkbox" v-model="gifRepeat" />
            循环播放
          </label>
        </div>
        <button 
          class="export-btn gif" 
          @click="exportGIF"
          :disabled="isExportingGIF"
        >
          {{ isExportingGIF ? '生成中...' : '下载GIF' }}
        </button>
      </div>
      
      <div v-if="gifProgress > 0" class="progress-bar">
        <div 
          class="progress-fill" 
          :style="{ width: gifProgress + '%' }"
        ></div>
        <span class="progress-text">{{ Math.round(gifProgress) }}%</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  layers: {
    type: Array,
    required: true
  },
  canvasSize: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['exporting'])

const exportScale = ref(4)
const gifDelay = ref(500)
const gifRepeat = ref(true)
const isExportingGIF = ref(false)
const gifProgress = ref(0)

const generateMergedCanvas = async (scale = 1) => {
  const mergedCanvas = document.createElement('canvas')
  mergedCanvas.width = props.canvasSize * scale
  mergedCanvas.height = props.canvasSize * scale
  const ctx = mergedCanvas.getContext('2d')
  
  ctx.imageSmoothingEnabled = false

  for (const layer of props.layers) {
    if (!layer.visible) continue
    
    if (layer.imageData) {
      const img = new Image()
      img.src = layer.imageData
      
      await new Promise((resolve) => {
        img.onload = () => {
          ctx.globalAlpha = layer.opacity
          ctx.drawImage(img, 0, 0, props.canvasSize * scale, props.canvasSize * scale)
          ctx.globalAlpha = 1
          resolve()
        }
        img.onerror = resolve
      })
    }
  }

  return mergedCanvas
}

const exportPNG = async () => {
  const mergedCanvas = await generateMergedCanvas(exportScale.value)
  
  const link = document.createElement('a')
  link.download = `pixel-art-${Date.now()}.png`
  link.href = mergedCanvas.toDataURL('image/png')
  link.click()
}

const exportGIF = async () => {
  if (isExportingGIF.value) return
  
  isExportingGIF.value = true
  gifProgress.value = 0
  emit('exporting', true)

  try {
    const visibleLayers = props.layers.filter(l => l.visible && l.imageData)
    
    if (visibleLayers.length === 0) {
      alert('没有可见的图层可导出为GIF')
      return
    }

    if (visibleLayers.length === 1) {
      alert('至少需要2个可见图层才能创建GIF动画')
      return
    }

    const GIF = await import('gif.js')
    
    const gif = new GIF({
      workers: 2,
      quality: 10,
      width: props.canvasSize,
      height: props.canvasSize,
      workerScript: '/gif.worker.js'
    })

    for (let i = 0; i < visibleLayers.length; i++) {
      const layer = visibleLayers[i]
      
      const canvas = document.createElement('canvas')
      canvas.width = props.canvasSize
      canvas.height = props.canvasSize
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = false
      
      const img = new Image()
      img.src = layer.imageData
      
      await new Promise((resolve) => {
        img.onload = () => {
          ctx.globalAlpha = layer.opacity
          ctx.drawImage(img, 0, 0, props.canvasSize, props.canvasSize)
          
          gif.addFrame(canvas, {
            copy: true,
            delay: gifDelay.value
          })
          
          gifProgress.value = ((i + 1) / visibleLayers.length) * 50
          resolve()
        }
        img.onerror = resolve
      })
    }

    gif.on('progress', (p) => {
      gifProgress.value = 50 + p * 50
    })

    gif.on('finished', (blob) => {
      const link = document.createElement('a')
      link.download = `pixel-art-gif-${Date.now()}.gif`
      link.href = URL.createObjectURL(blob)
      link.click()
      
      isExportingGIF.value = false
      gifProgress.value = 0
      emit('exporting', false)
    })

    gif.render()
    
  } catch (error) {
    console.error('GIF导出失败:', error)
    alert('GIF导出失败，请检查控制台')
    isExportingGIF.value = false
    gifProgress.value = 0
    emit('exporting', false)
  }
}
</script>

<style scoped>
.export-panel {
  background-color: #2a2a4e;
  padding: 16px;
  border-radius: 8px;
  min-width: 280px;
}

h3 {
  font-size: 14px;
  color: #8888aa;
  margin: 0 0 16px 0;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.export-section {
  border-bottom: 1px solid #3a3a5e;
  padding-bottom: 16px;
  margin-bottom: 16px;
}

.export-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
  margin-bottom: 0;
}

h4 {
  font-size: 13px;
  color: #9999bb;
  margin: 0 0 12px 0;
}

.export-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.option-group label {
  font-size: 13px;
  color: #bbb;
}

.scale-slider,
.delay-slider {
  width: 100%;
  height: 6px;
  background-color: #3a3a5e;
  border-radius: 3px;
  -webkit-appearance: none;
  appearance: none;
}

.scale-slider::-webkit-slider-thumb,
.delay-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background-color: #7a7aae;
  border-radius: 50%;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.scale-slider::-webkit-slider-thumb:hover,
.delay-slider::-webkit-slider-thumb:hover {
  background-color: #9a9ace;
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

.export-btn {
  padding: 12px 20px;
  border: none;
  border-radius: 6px;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.export-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.export-btn.png {
  background: linear-gradient(135deg, #4a7a4a, #3a6a3a);
}

.export-btn.png:hover:not(:disabled) {
  background: linear-gradient(135deg, #5a8a5a, #4a7a4a);
  transform: translateY(-1px);
}

.export-btn.gif {
  background: linear-gradient(135deg, #7a4a7a, #6a3a6a);
}

.export-btn.gif:hover:not(:disabled) {
  background: linear-gradient(135deg, #8a5a8a, #7a4a7a);
  transform: translateY(-1px);
}

.progress-bar {
  position: relative;
  height: 24px;
  background-color: #3a3a5e;
  border-radius: 12px;
  overflow: hidden;
  margin-top: 12px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #7a4a7a, #9a5a9a);
  transition: width 0.1s ease;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}
</style>
