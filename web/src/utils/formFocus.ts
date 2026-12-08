export function focusFirstErrorOrRequiredField(formIdOrElement?: string | HTMLElement): boolean {
  let form: HTMLElement | null = null

  if (typeof formIdOrElement === 'string') {
    form = document.getElementById(formIdOrElement)
  } else if (formIdOrElement instanceof HTMLElement) {
    form = formIdOrElement
  }

  if (!form) {
    form =
      document.getElementById('booking-form') || document.getElementById('data-form') || document.querySelector('form')
  }
  if (!form) return false

  const errorElement = form.querySelector(
    '.border-red-500, .border-red-400, .border-rose-500, [aria-invalid="true"], .invalid',
  ) as HTMLElement | null
  if (errorElement) {
    const inputInside = errorElement.querySelector(
      'input:not([type="hidden"]), select, textarea, [tabindex="0"]',
    ) as HTMLElement | null
    if (inputInside) {
      inputInside.focus()
      inputInside.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return true
    }
    errorElement.focus()
    errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return true
  }

  const errorText = form.querySelector('.text-red-500, .text-error-500, .text-rose-500')
  if (errorText) {
    const parent = errorText.parentElement
    if (parent) {
      const input = parent.querySelector(
        'input:not([type="hidden"]), select, textarea, [tabindex="0"]',
      ) as HTMLElement | null
      if (input) {
        input.focus()
        input.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return true
      }
    }
  }

  const requiredElements = form.querySelectorAll('[required]')
  for (const el of Array.from(requiredElements)) {
    const input = (
      el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA'
        ? el
        : el.querySelector('input:not([type="hidden"]), select, textarea')
    ) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null

    if (input && !input.value) {
      input.focus()
      input.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return true
    }
  }

  return false
}
