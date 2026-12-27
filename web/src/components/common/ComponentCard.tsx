import React from 'react'
import { cn } from '../ui/cn.js'

export interface ComponentCardProps {
  title?: string
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  desc?: string
  dateRangePickerEnabled?: boolean
  dateRangePickerPlaceholder?: string
  dateRangePickerOnChange?: (date: Date[]) => void
  searchEnabled?: boolean
  searchPlaceholder?: string
  searchOnChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  statusRightCornerEnabled?: boolean
  statusRightCorner?: React.ReactNode
  footer?: React.ReactNode
  footerEnabled?: boolean
  headerEnabled?: boolean
}

export const ComponentCard: React.FC<ComponentCardProps> = ({
  title,
  children,
  className = '',
  bodyClassName = 'p-3',
  desc = '',
  searchEnabled = false,
  searchPlaceholder = 'Search',
  searchOnChange,
  statusRightCornerEnabled = false,
  statusRightCorner,
  footer,
  footerEnabled = false,
  headerEnabled = true,
}) => {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900',
        className,
      )}
    >
      {headerEnabled && (
        <div className="shrink-0 px-5 py-4 bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between">
            {title && <h3 className="text-base font-semibold text-gray-900 lg:block dark:text-white/90">{title}</h3>}
            <div className="flex items-center space-x-4">
              {searchEnabled && (
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2">
                    <svg
                      className="fill-gray-500 dark:fill-gray-400"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
                        fill=""
                      />
                    </svg>
                  </span>
                  <input
                    type="text"
                    onChange={searchOnChange}
                    placeholder={searchPlaceholder}
                    className="shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-14 pl-12 text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden xl:w-[430px] dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                  />
                </div>
              )}
              {statusRightCornerEnabled && <div className="relative">{statusRightCorner}</div>}
            </div>
          </div>
          {desc && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{desc}</p>}
        </div>
      )}

      <div className={bodyClassName}>{children}</div>

      {footerEnabled && (
        <div className="min-h-14 shrink-0 p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-800/30">
          <div className="flex justify-center space-x-4">{footer}</div>
        </div>
      )}
    </div>
  )
}

export default ComponentCard
