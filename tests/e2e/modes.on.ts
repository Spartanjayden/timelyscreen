import { test } from '@playwright/test'
import { db } from './helpers'

test('switch the earlier modes on, in the local database', async () => {
  await db.query(`update ts_private.settings set value = 'on' where key = 'modes'`)
})
