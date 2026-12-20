// What all settings pages have in common, so that they look like one product.
const focus = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1'

/** Where every page starts beside the menu, and the one right edge they share: the content is at most 72rem wide. */
export const pageSides = 'px-2 md:pl-8 md:pr-[max(2rem,calc(100%-74rem))]'
export const pageSpace = `${pageSides} pb-6 pt-2 md:pb-8 md:pt-6`

/** One title per page with its one or two lines; a page that starts with tabs starts with them instead. */
export const pageTitle = 'text-xl font-semibold leading-7 text-gray-900'
export const pageText = 'mt-1 max-w-3xl text-sm text-gray-500'
export const sectionTitle = 'text-base font-semibold leading-6 text-gray-900'

export const tabList = 'flex gap-7 overflow-x-auto border-b border-gray-200'
export const tabButton = (chosen: boolean) => `whitespace-nowrap border-b-2 bg-transparent px-0 pb-[11px] pt-[3px] max-lg:pb-3 max-lg:pt-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${chosen ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`

/** The head of a table without a frame. */
export const tableHead = 'border-b border-gray-200 text-left text-xs font-medium text-gray-500'

/** One blue main button; the others white with a border; what removes something in red words. Below 1024 px 44 px high for fingers. */
const button = `inline-flex min-h-9 max-lg:min-h-11 items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focus}`
export const primaryButton = `${button} bg-blue-600 px-4 py-2 text-white hover:bg-blue-700`
export const secondaryButton = `${button} border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50`
/** The answer to "really remove it?". */
export const dangerButton = `${button} bg-red-600 px-3 py-1.5 text-white hover:bg-red-700`
export const removeButton = `${button} -mr-2.5 px-2.5 py-1.5 text-red-700 hover:bg-red-50`
export const linkButton = `rounded max-lg:min-h-11 max-lg:px-2 max-lg:-mx-2 text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline disabled:opacity-50 ${focus}`
