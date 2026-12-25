import type { PropsWithChildren } from 'react'
import './app.scss'
import ReviewHost from './preview/ReviewHost'
import { createElement } from 'react'

function App({ children }: PropsWithChildren) {
  return createElement(ReviewHost, null, children)
}

export default App
