import { LoadingState } from '@/components/admin/ui'
import styles from '@/components/admin/admin.module.css'

export default function AdminLoading() {
  return (
    <div className={styles.accessPage}>
      <LoadingState text="Opening your store workspace…" />
    </div>
  )
}
