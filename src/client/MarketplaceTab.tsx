import { useState, type FormEvent, type ReactNode } from 'react'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { MarketplaceAddReceipt, MarketplaceEntry, MarketplaceSearchResult } from '../types.ts'
import type { LocaleKey } from './locales.ts'

export interface MarketplaceInjected {
  search: (query: string) => Promise<MarketplaceSearchResult>
  add: (repository: string) => Promise<MarketplaceAddReceipt>
  confirm: (entry: MarketplaceEntry) => boolean
}

export type MarketplaceProps =
  PropsRuntime<'settings.plugins.tab'>
  & PropsLocale<'dsh.pluginMarketplace'>
  & InjectFace<MarketplaceInjected>

type SearchState =
  | { status: 'idle' }
  | { status: 'searching' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: MarketplaceSearchResult }

const examples = ['balance', 'memory', 'tools'] as const

/** Render discovery guidance, cards, expandable details, and explicit install actions. */
export function MarketplaceTab({ search, add, confirm, t }: MarketplaceProps): ReactNode {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<SearchState>({ status: 'idle' })
  const [expanded, setExpanded] = useState<string>()
  const [installing, setInstalling] = useState<string>()
  const [notice, setNotice] = useState<string>()

  const runSearch = async (value: string): Promise<void> => {
    setState({ status: 'searching' })
    setExpanded(undefined)
    setNotice(undefined)
    try {
      setState({ status: 'ready', result: await search(value) })
    } catch (error) {
      setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  const submit = (event: FormEvent): void => { event.preventDefault(); void runSearch(query) }

  const install = async (entry: MarketplaceEntry): Promise<void> => {
    if (!confirm(entry)) return
    setInstalling(entry.repository)
    setNotice(undefined)
    try {
      const receipt = await add(entry.repository)
      setNotice(t('installed', { packageName: receipt.packageName }))
    } catch (error) {
      setNotice(t('installError', { message: error instanceof Error ? error.message : String(error) }))
    } finally {
      setInstalling(undefined)
    }
  }

  const entries = state.status === 'ready' ? state.result.entries : []
  return <div className="dpm-root" aria-busy={state.status === 'searching'}>
    <div><h3 className="dpm-title">{t('title')}</h3><p className="dpm-intro">{t('intro')}</p></div>
    <form className="dpm-form" onSubmit={submit}>
      <label htmlFor="dpm-query">{t('label')}</label>
      <div className="dpm-search">
        <input id="dpm-query" type="search" maxLength={100} value={query} placeholder={t('placeholder')}
          onChange={event => { setQuery(event.currentTarget.value) }} />
        <button className="dpm-primary" type="submit" disabled={state.status === 'searching'}>{t('search')}</button>
      </div>
      <div className="dpm-examples"><span>{t('examples')}</span>{examples.map(example =>
        <button className="dpm-chip" key={example} type="button" onClick={() => { setQuery(example); void runSearch(example) }}>{example}</button>)}</div>
    </form>
    <p className="dpm-security">{t('security')}</p>
    <div className="dpm-heading"><h3>{t('results')}</h3>{state.status === 'ready' && state.result.rateLimitRemaining !== null
      ? <span>{t('remaining', { count: state.result.rateLimitRemaining })}</span> : null}</div>
    {state.status === 'idle' ? <p className="dpm-status">{t('initial')}</p> : null}
    {state.status === 'searching' ? <p className="dpm-status">{t('searching')}</p> : null}
    {state.status === 'error' ? <p className="dpm-status dpm-error" role="alert">{t('error')} {state.message}</p> : null}
    {state.status === 'ready' && entries.length === 0 ? <p className="dpm-status">{t('empty')}</p> : null}
    {notice === undefined ? null : <p className="dpm-notice" role="status">{notice}</p>}
    {entries.length === 0 ? null : <ul className="dpm-cards">{entries.map(entry => {
      const open = expanded === entry.repository
      const busy = installing === entry.repository
      return <li className="dpm-card" key={entry.repository}>
        <div className="dpm-head"><div className="dpm-copy">
          <a href={entry.htmlUrl} target="_blank" rel="noreferrer">{entry.repository}</a>
          <code>{entry.packageName}</code><p>{entry.description ?? entry.packageName}</p>
          <span>★ {entry.stars} · ⑂ {entry.forks}</span>
        </div><button className="dpm-primary dpm-install" type="button" disabled={installing !== undefined}
          onClick={() => { void install(entry) }}>{busy ? t('installing') : t('install')}</button></div>
        <button className="dpm-toggle" type="button" aria-expanded={open}
          onClick={() => { setExpanded(current => current === entry.repository ? undefined : entry.repository) }}>
          {open ? t('hide') : t('details')}<span aria-hidden="true">⌄</span></button>
        {open ? <dl className="dpm-details">
          <div><dt>{t('package')}</dt><dd>{entry.packageName}</dd></div>
          <div><dt>{t('branch')}</dt><dd>{entry.defaultBranch}</dd></div>
          <div><dt>{t('license')}</dt><dd>{entry.license ?? t('unlicensed')}</dd></div>
          <div><dt>{t('updated')}</dt><dd>{new Date(entry.updatedAt).toLocaleDateString()}</dd></div>
          <div><dt>{t('repository')}</dt><dd><a href={entry.htmlUrl} target="_blank" rel="noreferrer">{entry.htmlUrl}</a></dd></div>
        </dl> : null}
      </li>
    })}</ul>}
  </div>
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'dsh.pluginMarketplace': LocaleKey
  }
}
