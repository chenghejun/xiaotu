import { useEffect, useState, type PropsWithChildren } from 'react'
import ReviewLayer from './ReviewLayer'

export default function ReviewHost({ children }: PropsWithChildren) {
  const [context, setContext] = useState({ id: 'home', label: '首页' })
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.data?.type !== 'xiaotu:review-context') return
      setContext({ id: event.data.id, label: event.data.label })
    }
    window.addEventListener('message', receive)
    window.parent.postMessage({ type: 'xiaotu:review-ready' }, '*')
    return () => window.removeEventListener('message', receive)
  }, [])
  return <ReviewLayer projectId='xiaotu-visual-redesign' pageId={context.id} pageLabel={context.label}>{children}</ReviewLayer>
}
