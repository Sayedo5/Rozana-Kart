import { createDatabase } from '../lib/server/db'
import { seedCatalogue } from '../lib/server/catalogue'
import { bootstrapOwner, validateOwnerOptions } from '../lib/server/setup'
import { products } from '../lib/mock-data/products'

async function main() {
  const owner = { email: process.env.ADMIN_EMAIL,password: process.env.ADMIN_PASSWORD,production: process.env.NODE_ENV === 'production' }
  // Refuse an implicit public owner before touching the database.
  validateOwnerOptions(owner)
  const db = await createDatabase()
  try {
    const seeded = await seedCatalogue(db,products)
    const result = await bootstrapOwner(db,owner)
    console.log(`Database ready (${db.driver}); ${seeded} new catalogue products seeded. Existing products and stock preserved.`)
    console.log(result.created ? 'Administrator created by explicit setup.' : 'Existing administrator preserved; credentials were not reset.')
    if (result.localCredentialsFile) console.log(`Local credentials saved in ignored file: ${result.localCredentialsFile}`)
  } finally { await db.close() }
}
main().catch(error => {
  console.error('Database setup failed:',error instanceof Error && /^(Supply both|Production setup|Owner email)/.test(error.message) ? error.message : 'Check the database configuration and valid owner credentials. No credentials are printed.')
  process.exitCode = 1
})
