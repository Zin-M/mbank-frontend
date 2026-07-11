import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { unstableSetRender } from 'antd'
import './index.css'
import App from './App'

// antd v5 static methods (message / notification / Modal) render through React's
// legacy ReactDOM.render, which was removed in React 19 — so without this they
// silently do nothing. Route antd's imperative rendering through createRoot.
// Equivalent to the @ant-design/v5-patch-for-react-19 package.
unstableSetRender((node, container) => {
  const root = (container as Element & { _reactRoot?: Root })._reactRoot
    ?? ((container as Element & { _reactRoot?: Root })._reactRoot = createRoot(container));
  root.render(node);
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    root.unmount();
  };
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
