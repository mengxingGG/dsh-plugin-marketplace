import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings-plugins/client'
import { ADD_ROUTE, SEARCH_ROUTE, type MarketplaceAddReceipt, type MarketplaceResponse, type MarketplaceSearchResult } from '../types.ts'
import { MarketplaceTab, type MarketplaceInjected } from './MarketplaceTab.tsx'
import { en, zh } from './locales.ts'
import { styles } from './styles.ts'

const NS = 'dsh.pluginMarketplace'
export const inject = ['slots', 'locale']

async function post<T>(route: string, body: unknown): Promise<T> {
  const response = await fetch(route, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify(body),
  })
  const result = await response.json() as MarketplaceResponse<T>
  if (!result.ok) throw new Error(result.error)
  return result.value
}

/** Register the marketplace as an ordinary Plugins settings tab. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-plugin-marketplace: dictionaries')
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = 'dsh-plugin-marketplace'
    style.textContent = styles
    document.head.append(style)
    return () => { style.remove() }
  }, 'dsh-plugin-marketplace: styles')
  const t = ctx.locale.bind(NS)
  const injected = (): MarketplaceInjected => ({
    search: query => post<MarketplaceSearchResult>(SEARCH_ROUTE, { query }),
    add: repository => post<MarketplaceAddReceipt>(ADD_ROUTE, { repository }),
    confirm: entry => window.confirm(t('confirm', { packageName: entry.packageName, repository: entry.repository })),
  })
  ctx.slots.inject('settings.plugins.tab', () => ctx.slots.register({
    name: 'settings.plugins.tab', id: 'marketplace', order: 5,
    label: () => t('tab'), locale: NS, inject: injected,
  }, MarketplaceTab))
}

export type { MarketplaceInjected, MarketplaceProps } from './MarketplaceTab.tsx'
