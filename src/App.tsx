
import { RouterProvider } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider } from 'antd'
import enUS from 'antd/locale/en_US'
import { ProConfigProvider, enUSIntl } from '@ant-design/pro-components'
import { router } from './routes/router'
import './index.css' // Import global css if needed, though vite starter usually has it in main.tsx

// Create a client
const queryClient = new QueryClient()

function App() {
  return (
    <ConfigProvider
      locale={enUS}
      theme={{
        token: {
          colorPrimary: '#667eea',
          borderRadius: 6,
        },
      }}
    >
      <ProConfigProvider intl={enUSIntl}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </ProConfigProvider>
    </ConfigProvider>
  )
}

export default App
