<template>
  <div class="canvas-container" ref="containerRef">
    <div class="canvas-wrapper" :style="wrapperStyle">
      <canvas
        v-for="(layer, index) in layers"
        :key="layer.id"
        :ref="el => setCanvasRef(el, index)"
        :width="actualDisplaySize"
        :height="actualDisplaySize"
        class="layer-canvas"
        :style="{
          zIndex: index,
          opacity: layer.visible ? layer.opacity : 0,
          pointerEvents: index === currentLayerIndex ? 'auto' : 'none'
        }"
        @mousedown="handleMouseDown"
        @mousemove="handleMouseMove"
        @mouseup="handleMouseUp"
        @mouseleave="handleMouseLeave"
      />
      <canvas
        ref="gridCanvas"
        :width="actualDisplaySize"
        :height="actualDisplaySize"
        class="grid-canvas"
        :style="gridStyle"
      />
      <canvas
        ref="previewCanvas"
        :width="actualDisplaySize"
        :height="actualDisplaySize"
        class="preview-canvas"
        :style="previewStyle"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'

const props = defineProps({
  canvasSize: {
    type: Number,
    default: 32
  },
  pixelSize: {
    type: Number,
    default: 20
  },
  layers: {
    type: Array,
    required: true
  },
  currentLayerIndex: {
    type: Number,
    required: true
  },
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
  showGrid: {
    type: Boolean,
    default: true
  },
  showPreview: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['colorPicked', 'layerDataUpdated'])

const containerRef = ref(null)
const gridCanvas = ref(null)
const previewCanvas = ref(null)
const canvasRefs = ref([])

const isDrawing = ref(false)
const lastPixelPos = ref(null)

const actualDisplaySize = computed(() => props.canvasSize * props.pixelSize)

const wrapperStyle = computed(() => ({
  width: `${actualDisplaySize.value}px`,
  height: `${actualDisplaySize.value}px`,
  position: 'relative'
}))

const gridStyle = computed(() => ({
  width: '100%',
  height: '100%',
  position: 'absolute',
  top: 0,
  left: 0,
  pointerEvents: 'none',
  zIndex: 9999
}))

const previewStyle = computed(() => ({
  width: '100px',
  height: '100px',
  position: 'absolute',
  top: '10px',
  right: '10px',
  border: '2px solid #444',
  borderRadius: '4px',
  zIndex: 10000,
  display: props.showPreview ? 'block' : 'none',
  imageRendering: 'pixelated'
}))

const setCanvasRef = (el, index) => {
  if (el) {
    canvasRefs.value[index] = el
  }
}

const getCurrentCanvas = () => canvasRefs.value[props.currentLayerIndex]
const getCurrentCtx = () => {
  const canvas = getCurrentCanvas()
  return canvas ? canvas.getContext('2d', { willReadFrequently: true }) : null
}

const getGridCtx = () => gridCanvas.value ? gridCanvas.value.getContext('2d') : null
const getPreviewCtx = () => previewCanvas.value ? previewCanvas.value.getContext('2d') : null

const getPixelPosition = (event) => {
  const canvas = getCurrentCanvas()
  if (!canvas) return null

  const rect = canvas.getBoundingClientRect()
  
  const actualPixelSizeX = rect.width / props.canvasSize
  const actualPixelSizeY = rect.height / props.canvasSize
  
  const x = Math.floor((event.clientX - rect.left) / actualPixelSizeX)
  const y = Math.floor((event.clientY - rect.top) / actualPixelSizeY)

  if (x >= 0 && x < props.canvasSize && y >= 0 && y < props.canvasSize) {
    return { x, y }
  }
  return null
}

const drawPixel = (ctx, x, y, color) => {
  ctx.fillStyle = color
  ctx.fillRect(x * props.pixelSize, y * props.pixelSize, props.pixelSize, props.pixelSize)
}

const getPixelColor = (ctx, x, y) => {
  const pixelData = ctx.getImageData(
    x * props.pixelSize + props.pixelSize / 2,
    y * props.pixelSize + props.pixelSize / 2,
    1, 1
  ).data
  return `rgba(${pixelData[0]}, ${pixelData[1]}, ${pixelData[2]}, ${pixelData[3] / 255})`
}

const floodFill = (ctx, startX, startY, fillColor) => {
  const targetColor = getPixelColor(ctx, startX, startY)
  
  if (targetColor === fillColor) return

  const targetColorObj = parseColor(targetColor)
  const fillColorObj = parseColor(fillColor)

  if (colorsMatch(targetColorObj, fillColorObj)) return

  const stack = [{ x: startX, y: startY }]
  const visited = new Set()

  while (stack.length > 0) {
    const { x, y } = stack.pop()
    const key = `${x},${y}`

    if (visited.has(key)) continue
    if (x < 0 || x >= props.canvasSize || y < 0 || y >= props.canvasSize) continue

    const currentColor = getPixelColor(ctx, x, y)
    const currentColorObj = parseColor(currentColor)

    if (!colorsMatch(currentColorObj, targetColorObj)) continue

    visited.add(key)
    drawPixel(ctx, x, y, fillColor)

    stack.push({ x: x + 1, y })
    stack.push({ x: x - 1, y })
    stack.push({ x, y: y + 1 })
    stack.push({ x, y: y - 1 })
  }
}

const parseColor = (color) => {
  if (color.startsWith('#')) {
    const hex = color.slice(1)
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return { r, g, b, a: 255 }
  }
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (match) {
    return {
      r: parseInt(match[1]),
      g: parseInt(match[2]),
      b: parseInt(match[3]),
      a: match[4] ? parseFloat(match[4]) * 255 : 255
    }
  }
  return { r: 0, g: 0, b: 0, a: 0 }
}

const colorsMatch = (c1, c2, tolerance = 5) => {
  return Math.abs(c1.r - c2.r) <= tolerance &&
         Math.abs(c1.g - c2.g) <= tolerance &&
         Math.abs(c1.b - c2.b) <= tolerance &&
         Math.abs(c1.a - c2.a) <= tolerance
}

const isTransparent = (colorObj) => {
  return colorObj.a === 0
}

const handleToolAction = (x, y, isDragging = false) => {
  const ctx = getCurrentCtx()
  if (!ctx) return

  switch (props.currentTool) {
    case 'pencil':
      drawPixel(ctx, x, y, props.primaryColor)
      updateLayerData()
      break
    case 'eraser':
      ctx.clearRect(
        x * props.pixelSize,
        y * props.pixelSize,
        props.pixelSize,
        props.pixelSize
      )
      updateLayerData()
      break
    case 'bucket':
      if (!isDragging) {
        floodFill(ctx, x, y, props.primaryColor)
        updateLayerData()
      }
      break
    case 'eyedropper':
      if (!isDragging) {
        const color = getPixelColor(ctx, x, y)
        emit('colorPicked', color)
      }
      break
  }
}

const updateLayerData = () => {
  const canvas = getCurrentCanvas()
  if (canvas) {
    emit('layerDataUpdated', canvas.toDataURL())
  }
}

const drawGrid = () => {
  const ctx = getGridCtx()
  if (!ctx) return

  ctx.clearRect(0, 0, actualDisplaySize.value, actualDisplaySize.value)

  if (!props.showGrid) return

  ctx.strokeStyle = 'rgba(100, 100, 100, 0.5)'
  ctx.lineWidth = 1

  for (let i = 0; i <= props.canvasSize; i++) {
    ctx.beginPath()
    ctx.moveTo(i * props.pixelSize, 0)
    ctx.lineTo(i * props.pixelSize, actualDisplaySize.value)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(0, i * props.pixelSize)
    ctx.lineTo(actualDisplaySize.value, i * props.pixelSize)
    ctx.stroke()
  }
}

const restoreLayerCanvas = async (index) => {
  const layer = props.layers[index]
  if (!layer || !layer.imageData) return
  
  const canvas = canvasRefs.value[index]
  if (!canvas) return
  
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  
  const img = new Image()
  img.src = layer.imageData
  
  return new Promise((resolve) => {
    img.onload = () => {
      ctx.clearRect(0, 0, actualDisplaySize.value, actualDisplaySize.value)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, actualDisplaySize.value, actualDisplaySize.value)
      resolve()
    }
    img.onerror = resolve
  })
}

const restoreAllLayers = async () => {
  for (let i = 0; i < props.layers.length; i++) {
    await restoreLayerCanvas(i)
  }
}

const updatePreview = () => {
  const previewCtx = getPreviewCtx()
  if (!previewCtx) return

  previewCtx.clearRect(0, 0, 100, 100)

  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = props.canvasSize
  tempCanvas.height = props.canvasSize
  const tempCtx = tempCanvas.getContext('2d')

  const scale = 100 / props.canvasSize

  props.layers.forEach((layer) => {
    if (!layer.visible || !layer.imageData) return

    const layerCanvas = document.createElement('canvas')
    layerCanvas.width = props.canvasSize
    layerCanvas.height = props.canvasSize
    const layerCtx = layerCanvas.getContext('2d')

    const img = new Image()
    img.src = layer.imageData
    img.onload = () => {
      layerCtx.globalAlpha = layer.opacity
      layerCtx.drawImage(img, 0, 0)
      tempCtx.drawImage(layerCanvas, 0, 0)
    }
  })

  requestAnimationFrame(() => {
    previewCtx.imageSmoothingEnabled = false
    previewCtx.drawImage(tempCanvas, 0, 0, 100, 100)
  })
}

const handleMouseDown = (event) => {
  const pos = getPixelPosition(event)
  if (!pos) return

  isDrawing.value = true
  lastPixelPos.value = pos
  handleToolAction(pos.x, pos.y, false)
  updatePreview()
}

const handleMouseMove = (event) => {
  if (!isDrawing.value) return

  const pos = getPixelPosition(event)
  if (!pos) return

  if (lastPixelPos.value && 
      (lastPixelPos.value.x !== pos.x || lastPixelPos.value.y !== pos.y)) {
    lastPixelPos.value = pos
    handleToolAction(pos.x, pos.y, true)
    updatePreview()
  }
}

const handleMouseUp = () => {
  isDrawing.value = false
  lastPixelPos.value = null
}

const handleMouseLeave = () => {
  isDrawing.value = false
  lastPixelPos.value = null
}

watch(() => props.showGrid, () => {
  nextTick(drawGrid)
})

watch(() => props.layers, async () => {
  nextTick(async () => {
    await restoreAllLayers()
    updatePreview()
  })
}, { deep: true })

watch(() => props.showPreview, () => {
  if (props.showPreview) {
    nextTick(updatePreview)
  }
})

watch(() => props.canvasSize, () => {
  nextTick(() => {
    drawGrid()
    updatePreview()
  })
})

onMounted(() => {
  nextTick(async () => {
    drawGrid()
    await restoreAllLayers()
    updatePreview()
  })
})
</script>

<style scoped>
.canvas-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background-color: #2a2a4e;
  border-radius: 8px;
  overflow: auto;
  min-height: 400px;
  background-image: 
    linear-gradient(45deg, #333 25%, transparent 25%),
    linear-gradient(-45deg, #333 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #333 75%),
    linear-gradient(-45deg, transparent 75%, #333 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
}

.canvas-wrapper {
  position: relative;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.layer-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.grid-canvas {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  image-rendering: pixelated;
}

.preview-canvas {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
</style>
