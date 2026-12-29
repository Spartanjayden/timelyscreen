'use client'
import type { ReactNode } from 'react'

/** Closes once a link is chosen, because some lead to a place on the same page. */
export const Menu = ({ children }: { children: ReactNode }) => <details className="menu" onClick={(e) => { if ((e.target as Element).closest('a')) e.currentTarget.open = false }}>
  <summary>Menu</summary><div>{children}</div>
</details>
