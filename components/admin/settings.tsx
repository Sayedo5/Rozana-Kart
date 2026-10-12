'use client'

import { ArrowUpRight, Download, Globe2, Loader2, RefreshCw, Save } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { RatesResponse, StoreSettings } from '@/lib/commerce/types'
import { useAdmin, useSection } from './admin-context'
import { AdminApiError, date, downloadFile, errorMessage, request } from './api'
import { ErrorState, Field, LoadingState, PanelHeading } from './ui'
import styles from './admin.module.css'

function SettingsForm({ settings }: { settings: StoreSettings }) {
  const { perform, busy } = useAdmin()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    await perform(
      {
        action: 'settingsUpdate',
        settings: {
          storeName: String(data.get('storeName')).trim(),
          supportEmail: String(data.get('supportEmail')).trim(),
          bankInstructions: String(data.get('bankInstructions')).trim(),
        },
      },
      'Store settings saved.',
    )
  }
  return (
    <form onSubmit={submit}>
      <div className={styles.settingsFields}>
        <Field label="Store name">
          <input name="storeName" required maxLength={150} defaultValue={settings.storeName} />
        </Field>
        <Field label="Support email" hint="The contact address customers can use for help.">
          <input
            name="supportEmail"
            type="email"
            maxLength={254}
            defaultValue={settings.supportEmail}
          />
        </Field>
        <Field
          label="Manual bank transfer instructions"
          hint="Shown to customers choosing bank transfer. Include your account details and how to send a payment reference."
        >
          <textarea
            name="bankInstructions"
            maxLength={2000}
            rows={7}
            defaultValue={settings.bankInstructions}
          />
        </Field>
      </div>
      <div className={styles.actions} style={{ marginTop: 22 }}>
        <button className={styles.primaryButton} disabled={busy}>
          {busy ? <Loader2 size={16} className={styles.spin} /> : <Save size={16} />}
          {busy ? 'Saving…' : 'Save settings'}
        </button>
      </div>
    </form>
  )
}

function RatesCard() {
  const { handleError } = useAdmin()
  const [result, setResult] = useState<{
    key: number | null
    rates: RatesResponse | null
    error: string
  }>({ key: null, rates: null, error: '' })
  const [reload, setReload] = useState(0)
  const loading = result.key !== reload
  const rates = result.rates
  const error = result.key === reload ? result.error : ''
  useEffect(() => {
    const controller = new AbortController()
    request<RatesResponse>('/api/integrations/rates', { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) setResult({ key: reload, rates: value, error: '' })
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return
        setResult({ key: reload, rates: null, error: errorMessage(failure) })
        if (failure instanceof AdminApiError && (failure.status === 401 || failure.status === 403))
          handleError(failure)
      })
    return () => controller.abort()
  }, [reload, handleError])
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2>Exchange rate reference</h2>
          <p>USD to PKR · external rate feed</p>
        </div>
        <Globe2 size={20} color="#3ab0a2" />
      </div>
      <div className={styles.cardBody}>
        {loading ? (
          <LoadingState text="Fetching reference rate…" />
        ) : error ? (
          <div>
            <p className={styles.formError} role="alert">
              {error}
            </p>
            <p className={styles.caption}>
              The rate service is unavailable. Store prices continue to use PKR.
            </p>
          </div>
        ) : (
          rates && (
            <>
              <p className={styles.count}>1 {rates.base} =</p>
              <p className={styles.rate}>
                Rs. {rates.rate.toLocaleString('en-PK', { maximumFractionDigits: 4 })}
              </p>
              <p className={styles.count}>
                {rates.quote} · Updated {date(rates.updatedAt)}
              </p>
              <p className={styles.caption}>
                {rates.cached
                  ? 'Served from the server cache.'
                  : 'Retrieved from the rate provider.'}{' '}
                Fetched {date(rates.fetchedAt)}.
              </p>
              <p className={styles.info} style={{ marginTop: 18 }}>
                Reference only. Your product prices and orders remain in PKR; this feed does not
                change prices automatically.
              </p>
            </>
          )
        )}
        <p className={styles.rateAttribution}>
          <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">
            {rates?.attribution || 'Rates By Exchange Rate API'}{' '}
            <ArrowUpRight size={12} style={{ display: 'inline' }} />
          </a>
        </p>
        <button
          className={styles.secondaryButton}
          onClick={() => setReload((value) => value + 1)}
          disabled={loading}
          style={{ marginTop: 16 }}
        >
          <RefreshCw size={15} className={loading ? styles.spin : ''} />
          Refresh reference
        </button>
        <p className={styles.caption}>Refresh respects the provider’s server cache.</p>
      </div>
    </section>
  )
}

export function SettingsPanel() {
  const query = useSection('settings')
  const { notify, handleError } = useAdmin()
  const [downloading, setDownloading] = useState(false)
  async function backup() {
    setDownloading(true)
    try {
      await downloadFile(
        '/api/admin/backup',
        `rozana-operational-backup-${new Date().toISOString().slice(0, 10)}.json`,
      )
      notify('Operational backup downloaded.')
    } catch (error) {
      handleError(error)
    } finally {
      setDownloading(false)
    }
  }
  return (
    <>
      <PanelHeading
        eyebrow="A store that feels like yours"
        title="Settings"
        description="Edit your store details, review reference rates and download operational data."
        actions={
          <button
            className={styles.secondaryButton}
            onClick={query.refresh}
            disabled={query.loading}
          >
            <RefreshCw size={15} />
            Refresh settings
          </button>
        }
      />
      <div className={styles.settingGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Store details</h2>
              <p>Customer support and manual payment information</p>
            </div>
          </div>
          <div className={styles.cardBody}>
            {query.error ? (
              <ErrorState message={query.error} retry={query.refresh} />
            ) : query.loading || !query.data ? (
              <LoadingState />
            ) : (
              <SettingsForm
                key={JSON.stringify(query.data.settings)}
                settings={query.data.settings}
              />
            )}
          </div>
        </section>
        <RatesCard />
      </div>
      <section className={styles.backup}>
        <h2>Operational backup</h2>
        <p>
          Download the server’s operational JSON export of store records. Password hashes and
          session secrets are excluded. This export does not provide a full database restore.
        </p>
        <button className={styles.secondaryButton} onClick={backup} disabled={downloading}>
          {downloading ? <Loader2 size={16} className={styles.spin} /> : <Download size={16} />}
          {downloading ? 'Preparing backup…' : 'Download backup'}
        </button>
      </section>
    </>
  )
}
