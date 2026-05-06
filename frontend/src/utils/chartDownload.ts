import { saveAs } from 'file-saver'
import type { ECharts } from 'echarts'

const WATERMARK_TEXT = 'OS内核实验室终端竞分组'

interface WatermarkOptions {
  text?: string
  font?: string
  color?: string
  rotate?: number
  gap?: number
}

function addWatermark(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  options: WatermarkOptions = {}
): void {
  const {
    text = WATERMARK_TEXT,
    font = '50px Microsoft YaHei, sans-serif',
    color = 'rgba(0, 0, 0, 0.2)',
    rotate = -25,
  } = options

  const width = canvas.width
  const height = canvas.height

  ctx.save()
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const angle = (rotate * Math.PI) / 180
  ctx.translate(width / 2, height / 2)
  ctx.rotate(angle)

  ctx.fillText(text, 0, 0)

  ctx.restore()
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function downloadChartWithWatermark(
  chartInstances: (ECharts | null)[],
  filename: string = 'chart',
  watermarkOptions?: WatermarkOptions
): Promise<void> {
  const validCharts = chartInstances.filter((chart): chart is ECharts => chart !== null)
  
  if (validCharts.length === 0) {
    console.warn('No valid chart instances provided')
    return
  }

  const chartImages = await Promise.all(
    validCharts.map((chart) => {
      const dataUrl = chart.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#fff',
      })
      return loadImage(dataUrl)
    })
  )

  const totalWidth = chartImages.reduce((sum, img) => sum + img.width, 0)
  const maxHeight = Math.max(...chartImages.map((img) => img.height))

  const canvas = document.createElement('canvas')
  canvas.width = totalWidth
  canvas.height = maxHeight
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    console.error('Failed to get canvas context')
    return
  }

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  let currentX = 0
  for (const img of chartImages) {
    ctx.drawImage(img, currentX, 0)
    currentX += img.width
  }

  addWatermark(canvas, ctx, watermarkOptions)

  canvas.toBlob((blob) => {
    if (blob) {
      saveAs(blob, `${filename}.png`)
    }
  }, 'image/png')
}

export function downloadSingleChartWithWatermark(
  chartInstance: ECharts | null,
  filename: string = 'chart',
  watermarkOptions?: WatermarkOptions
): Promise<void> {
  return downloadChartWithWatermark(
    chartInstance ? [chartInstance] : [],
    filename,
    watermarkOptions
  )
}
