import { readFileSync } from 'node:fs'
import { test } from '@playwright/test'
import { db } from './helpers'

test('put the real rule back', async () => {
  const sql = readFileSync('supabase/migrations/20261224230000_one_lockdown.sql', 'utf8')
  await db.query(sql.match(/create function (ts_private\.lockdown_open\(\)[\s\S]*?\n\$\$;)/)![1].replace(/^/, 'create or replace function '))
})
