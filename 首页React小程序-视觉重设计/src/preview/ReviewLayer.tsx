import type { PropsWithChildren } from 'react'

export type ReviewProps = PropsWithChildren<{ projectId: string; pageId: string; pageLabel: string }>

export default function ReviewLayer({ children }: ReviewProps) {
  return <>{children}</>
}
