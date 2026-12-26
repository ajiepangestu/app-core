'use client'

import type { ComponentType } from 'react'
import dynamic from 'next/dynamic.js'
import type { AssistantChartData } from './AssistantView.js'

const createDynamic =
  (dynamic as unknown as { default?: (...args: any[]) => ComponentType<any> }).default ??
  (dynamic as unknown as (...args: any[]) => ComponentType<any>)

const ReactApexChart = createDynamic(
  () => import('react-apexcharts' as string) as Promise<{ default: ComponentType<Record<string, unknown>> }>,
  { ssr: false },
)

const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#0ea5e9', '#ef4444']

function formatNumber(val: number): string {
  if (!Number.isFinite(val)) return String(val)
  const rounded = Math.round(val * 100) / 100
  const [intPart, decPart] = String(rounded).split('.')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return decPart ? `${grouped},${decPart}` : grouped
}

export default function AssistantChart({ data }: { data: AssistantChartData }) {
  const isRadial = data.type === 'pie' || data.type === 'donut'
  const formatVal = (val: number) => {
    const formatted = formatNumber(val)
    return data.unit ? `${formatted} ${data.unit}` : formatted
  }

  const options: Record<string, unknown> = {
    chart: {
      type: data.type,
      toolbar: {
        show: true,
        tools: { download: true, selection: false, zoom: false, zoomin: false, zoomout: false, pan: false, reset: false },
      },
      fontFamily: 'inherit',
      background: 'transparent',
    },
    colors: CHART_COLORS,
    title: {
      text: data.title,
      style: { fontSize: '13px', fontWeight: 600 },
    },
    theme: { mode: typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light' },
    dataLabels: { enabled: isRadial },
    legend: { show: isRadial || data.series.length > 1, position: 'bottom', fontSize: '11px' },
    tooltip: {
      y: { formatter: formatVal },
    },
    ...(isRadial
      ? { labels: data.labels }
      : {
          plotOptions: {
            bar: { borderRadius: 4, columnWidth: data.labels.length > 8 ? '60%' : '45%' },
          },
          stroke: data.type === 'line' ? { curve: 'smooth', width: 2.5 } : { width: 0 },
          xaxis: {
            categories: data.labels,
            labels: {
              rotate: data.labels.length > 6 ? -35 : 0,
              rotateAlways: data.labels.length > 6,
              trim: true,
              style: { fontSize: '10px' },
            },
          },
          yaxis: {
            title: data.unit ? { text: data.unit, style: { fontSize: '10px', fontWeight: 500 } } : undefined,
            labels: {
              style: { fontSize: '10px' },
              formatter: (val: number) => formatNumber(val),
            },
          },
          grid: { strokeDashArray: 3 },
        }),
  }

  const series = isRadial
    ? data.series[0]?.values ?? []
    : data.series.map((s) => ({ name: s.name, data: s.values }))

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white p-2.5 shadow-xs dark:border-gray-700 dark:bg-gray-900">
      <ReactApexChart options={options} series={series} type={data.type} height={260} />
    </div>
  )
}
