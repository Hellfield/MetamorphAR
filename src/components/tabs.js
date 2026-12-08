import { escapeHtml } from '../utils/html.js'

/**
 * WAI-ARIA Tabs component markup. Call `initTabs(root)` after mounting to enable
 * click and keyboard navigation (ArrowLeft, ArrowRight, Home, End).
 *
 * @param {object} options
 * @param {string} options.id
 * @param {string} options.label  accessible name for the tablist
 * @param {{ id: string, label: string, panel: string }[]} options.items
 * @param {string} [options.selected]  id of the initially active item
 * @returns {string} HTML
 */
export function tabs({ id, label, items = [], selected }) {
  const safeId = escapeHtml(id)
  const activeId = items.some((item) => item.id === selected) ? selected : items[0]?.id

  const tabButtons = items
    .map((item) => {
      const safeItemId = escapeHtml(item.id)
      const tabId = `${safeId}-tab-${safeItemId}`
      const panelId = `${safeId}-panel-${safeItemId}`
      const isSelected = item.id === activeId

      return `
        <button
          class="tabs__tab"
          type="button"
          role="tab"
          id="${tabId}"
          aria-selected="${isSelected ? 'true' : 'false'}"
          aria-controls="${panelId}"
          tabindex="${isSelected ? '0' : '-1'}"
        >
          <span class="tabs__label">${escapeHtml(item.label)}</span>
        </button>
      `
    })
    .join('')

  const tabPanels = items
    .map((item) => {
      const safeItemId = escapeHtml(item.id)
      const tabId = `${safeId}-tab-${safeItemId}`
      const panelId = `${safeId}-panel-${safeItemId}`
      const isSelected = item.id === activeId

      return `
        <div
          class="tabs__panel"
          role="tabpanel"
          id="${panelId}"
          aria-labelledby="${tabId}"
          tabindex="0"
          ${isSelected ? '' : 'hidden'}
        >
          ${item.panel ?? ''}
        </div>
      `
    })
    .join('')

  return `
    <div class="tabs" id="${safeId}" data-tabs>
      <div class="tabs__list" role="tablist" aria-label="${escapeHtml(label)}">
        ${tabButtons}
      </div>
      ${tabPanels}
    </div>
  `
}

/**
 * Activates a tab within its owning tablist and reveals its controlled panel.
 * @param {HTMLElement} nextTab
 * @param {HTMLElement} tablist
 * @param {HTMLElement} widget
 */
function activateTab(nextTab, tablist, widget) {
  const allTabs = [...tablist.querySelectorAll('[role="tab"]')]
  const allPanels = [...widget.querySelectorAll('[role="tabpanel"]')].filter(
    (panel) => panel.closest('[data-tabs]') === widget,
  )

  for (const tab of allTabs) {
    const isSelected = tab === nextTab
    tab.setAttribute('aria-selected', isSelected ? 'true' : 'false')
    tab.setAttribute('tabindex', isSelected ? '0' : '-1')
  }

  const targetPanelId = nextTab.getAttribute('aria-controls')
  for (const panel of allPanels) {
    panel.hidden = panel.id !== targetPanelId
  }
}

/**
 * Attaches delegated click and keyboard listeners for all `[data-tabs]` widgets
 * inside `rootElement` using WAI-ARIA automatic activation.
 *
 * @param {HTMLElement | null} rootElement
 * @returns {() => void} cleanup function
 */
export function initTabs(rootElement) {
  if (!rootElement) return () => {}

  function resolveContext(target) {
    const tab = target instanceof Element ? target.closest('[role="tab"]') : null
    if (!tab || !rootElement.contains(tab)) return null
    const tablist = tab.closest('[role="tablist"]')
    const widget = tab.closest('[data-tabs]')
    if (!tablist || !widget || !rootElement.contains(widget)) return null
    return { tab, tablist, widget }
  }

  function handleClick(event) {
    const ctx = resolveContext(event.target)
    if (!ctx) return
    activateTab(ctx.tab, ctx.tablist, ctx.widget)
  }

  function handleKeyDown(event) {
    if (
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return
    }

    const ctx = resolveContext(event.target)
    if (!ctx) return

    const tabItems = [...ctx.tablist.querySelectorAll('[role="tab"]')].filter(
      (item) => !item.disabled && item.getAttribute('aria-disabled') !== 'true',
    )
    const currentIndex = tabItems.indexOf(ctx.tab)
    if (currentIndex === -1 || tabItems.length === 0) return

    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabItems.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabItems.length) % tabItems.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabItems.length - 1

    event.preventDefault()
    const nextTab = tabItems[nextIndex]
    activateTab(nextTab, ctx.tablist, ctx.widget)
    nextTab.focus()
  }

  rootElement.addEventListener('click', handleClick)
  rootElement.addEventListener('keydown', handleKeyDown)

  return () => {
    rootElement.removeEventListener('click', handleClick)
    rootElement.removeEventListener('keydown', handleKeyDown)
  }
}
