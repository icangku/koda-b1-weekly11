import { useState } from 'react'

export interface Paging {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

/** Page of a list that is paged by the backend. Other filters start at page 1. */
export function usePaging(filters: object) {
  const key = JSON.stringify(filters)
  const [current, setCurrent] = useState({ key, page: 1 })
  const [size, setSize] = useState(10)
  const page = current.key === key ? current.page : 1

  return {
    page,
    size,
    paging: (total: number): Paging => ({
      page,
      pageSize: size,
      total,
      onPage: (next) => setCurrent({ key, page: next }),
      onPageSize(next) {
        setSize(next)
        setCurrent({ key, page: 1 })
      },
    }),
  }
}
