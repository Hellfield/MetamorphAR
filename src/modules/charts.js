/**
 * Evolution chart (Chart.js): the recorded values of one measurement over time.
 * Every point is a saved record; the straight lines only join them, so nothing
 * is smoothed or predicted. Chart.js is imported only here, and Progreso loads
 * this module when there is something to draw.
 */
import { Chart, Interaction, LineController, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js'
import { formatMeasurement } from '../services/anthropometry.js'
import { dateTicks, valueRange } from '../utils/chartScale.js'
import { dayNumber, formatIsoDate, isoFromDayNumber } from '../utils/date.js'

Chart.register(LineController, LineElement, LinearScale, PointElement, Tooltip)

/** What the pointer reads: the nearest date, with every value recorded that day. */
Interaction.modes.nearestDay = (chart, event, _options, useFinalPosition) => {
  const [nearest] = Interaction.modes.nearest(chart, event, { axis: 'x', intersect: false }, useFinalPosition)
  if (!nearest) return []
  const { datasetIndex } = nearest
  const { data } = chart.data.datasets[datasetIndex]
  return chart
    .getDatasetMeta(datasetIndex)
    .data.map((element, index) => ({ element, datasetIndex, index }))
    .filter(({ index }) => data[index].x === data[nearest.index].x)
}

/** Longer time axes show the year in their dates. */
const DAYS_WITHOUT_YEAR = 300
const MAX_DATES = 7
/** With more values than these, their marks would hide the line: it goes alone. */
const MAX_MARKS = 20

/**
 * The text of a canvas does not follow the text size setting by itself, so it
 * is sized from the root font. It stops growing at 150 %, because larger dates
 * collide on a phone; the values are also in a table, at full size.
 */
const MAX_REM = 24 // pixels

/**
 * The measuring tape as the axis of time, as in the empty chart. Every written
 * date falls on a long mark; the other marks only divide the space between them.
 */
const tapeAxis = {
  id: 'tapeAxis',
  beforeDraw({ ctx, chartArea: { left, right, bottom }, scales: { x } }, _args, { height, color, markColor }) {
    // Proportions of the tape drawing (assets/cinta.svg): one repeat is a long mark and a short one.
    const repeat = (height * 6) / 7
    const part = height / 15
    const drawMark = (position, isLong) =>
      ctx.fillRect(Math.round(position - part / 2), bottom + 2 * part, Math.max(1, Math.round(part)), (isLong ? 7 : 3.5) * part)

    ctx.save()
    ctx.fillStyle = color
    ctx.fillRect(left - repeat / 2, bottom, right - left + repeat, height)
    ctx.fillStyle = markColor
    const dates = x.ticks.map(({ value }) => x.getPixelForValue(value))
    const stops = [left, ...dates, right].filter((stop, index, all) => index === 0 || stop - all[index - 1] > 1)
    stops.slice(1).forEach((end, index) => {
      const start = stops[index]
      const marks = 2 * Math.max(1, Math.round((end - start) / repeat))
      for (let mark = 0; mark < marks; mark++) {
        drawMark(start + ((end - start) * mark) / marks, mark % 2 === 0)
      }
    })
    drawMark(right, true)
    ctx.restore()
  },
}

/** Vertical line through the date being read. */
const readingLine = {
  id: 'readingLine',
  beforeDatasetsDraw({ ctx, chartArea, tooltip }, _args, { color }) {
    const [active] = tooltip?.getActiveElements() ?? []
    if (!active) return
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(active.element.x, chartArea.top)
    ctx.lineTo(active.element.x, chartArea.bottom)
    ctx.stroke()
    ctx.restore()
  },
}

/** Waits for the font of the app, because text drawn on a canvas does not update when it arrives. */
export async function loadChartFont() {
  try {
    await document.fonts.load('500 1rem "Manrope Variable"')
  } catch {
    // It could not be downloaded: the chart uses the system font, like the rest of the app.
  }
}

/**
 * @param {HTMLCanvasElement} canvas  inside a positioned element with a height
 * @param {import('../services/evolution.js').Evolution} evolution  with two values or more
 * @param {'kg' | 'cm'} unit
 * @returns {{ destroy: () => void }}
 */
export function drawEvolution(canvas, { points, from, to }, unit) {
  const styles = getComputedStyle(document.documentElement)
  const color = (name) => styles.getPropertyValue(`--color-${name}`).trim()
  const rem = Math.min(parseFloat(styles.fontSize), MAX_REM)
  const font = (size, weight) => ({
    family: styles.getPropertyValue('--font-family'),
    size: size * rem,
    weight,
  })

  const firstDay = dayNumber(from)
  const lastDay = dayNumber(to)
  const dateStyle = lastDay - firstDay > DAYS_WITHOUT_YEAR ? 'medium' : 'short'
  const dateFont = font(0.75, 500)

  /** How many dates fit along the axis: whole inside it at both ends, centered on their day between them. */
  function datesThatFit({ ctx, width }) {
    ctx.save()
    ctx.font = `${dateFont.weight} ${dateFont.size}px ${dateFont.family}`
    const label = Math.max(...[from, to].map((date) => ctx.measureText(formatIsoDate(date, dateStyle)).width))
    ctx.restore()
    const gaps = Math.floor(width / (1.5 * label + rem))
    if (gaps >= 2) return Math.min(gaps + 1, MAX_DATES)
    return width >= 2 * label + rem ? 2 : 1
  }

  const tapeHeight = parseFloat(styles.getPropertyValue('--tape-height')) * rem
  const values = valueRange(points.map(({ value }) => value))
  const sameDay = firstDay === lastDay ? 1 : 0 // two records of one day: give the axis a width

  return new Chart(canvas, {
    type: 'line',
    data: {
      datasets: [
        {
          data: points.map(({ recordedOn, value }) => ({ x: dayNumber(recordedOn), y: value })),
          clip: false, // whole points at both ends
          borderColor: color('primary'),
          borderWidth: 2,
          borderJoinStyle: 'round',
          pointRadius: points.length > MAX_MARKS ? 0 : 5,
          pointBackgroundColor: color('primary'),
          pointBorderColor: color('surface'),
          pointBorderWidth: 1.5,
          pointHoverRadius: 7,
          pointHoverBackgroundColor: color('accent'),
          pointHoverBorderColor: color('primary'),
          pointHoverBorderWidth: 2,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      interaction: { mode: 'nearestDay' },
      layout: { padding: { top: 0.5 * rem, right: 0.5 * rem } },
      scales: {
        x: {
          type: 'linear',
          min: firstDay - sameDay,
          max: lastDay + sameDay,
          border: { display: false },
          grid: { display: false, tickLength: tapeHeight }, // the tape goes in the space of the marks
          afterBuildTicks(axis) {
            const count = datesThatFit(axis)
            const days = count > 1 ? dateTicks(firstDay, lastDay, count) : [lastDay]
            axis.ticks = days.map((value) => ({ value }))
          },
          ticks: {
            autoSkip: false,
            align: sameDay ? 'center' : 'inner',
            maxRotation: 0,
            padding: 0.25 * rem,
            color: color('text-muted'),
            font: dateFont,
            callback: (day) => formatIsoDate(isoFromDayNumber(day), dateStyle),
          },
        },
        y: {
          suggestedMin: values.min,
          suggestedMax: values.max,
          border: { display: false },
          grid: { color: color('border-subtle'), drawTicks: false },
          ticks: {
            maxTicksLimit: 5,
            padding: 0.75 * rem,
            color: color('text-muted'),
            font: font(0.75, 500),
            // The unit goes once, on the highest value.
            callback: (value, index, ticks) =>
              index === ticks.length - 1 ? `${formatMeasurement(value)} ${unit}` : formatMeasurement(value),
          },
        },
      },
      plugins: {
        tapeAxis: { height: tapeHeight, color: color('accent'), markColor: color('text') },
        readingLine: { color: color('border') },
        tooltip: {
          displayColors: false,
          caretPadding: 10, // clear of the mark
          backgroundColor: color('text'),
          titleColor: color('on-primary'),
          titleFont: font(0.75, 500),
          titleMarginBottom: 0.125 * rem,
          bodyColor: color('on-primary'),
          bodyFont: font(1, 600),
          padding: 0.625 * rem,
          cornerRadius: 0.5 * rem,
          callbacks: {
            title: ([{ parsed }]) => formatIsoDate(isoFromDayNumber(parsed.x), 'medium'),
            label: ({ parsed }) => `${formatMeasurement(parsed.y)} ${unit}`,
          },
        },
      },
    },
    plugins: [tapeAxis, readingLine],
  })
}
