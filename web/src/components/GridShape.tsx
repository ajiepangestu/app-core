export interface GridShapeProps {
  src?: string
  className?: string
}

export function GridShape({ src = '/images/shape/grid-01.svg', className }: GridShapeProps) {
  const wrapperClass = className ?? 'absolute -z-1 w-full max-w-[250px] xl:max-w-[450px]'
  return (
    <>
      <div className={`top-0 right-0 ${wrapperClass}`}>
        <img width={540} height={254} src={src} alt="grid" />
      </div>
      <div className={`bottom-0 left-0 rotate-180 ${wrapperClass}`}>
        <img width={540} height={254} src={src} alt="grid" />
      </div>
    </>
  )
}

export default GridShape
