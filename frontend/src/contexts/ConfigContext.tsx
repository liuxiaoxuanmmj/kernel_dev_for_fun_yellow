import React, { createContext, useContext, ReactNode } from 'react'

interface ConfigContextType {
  apiUrl: string
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined)

export function ConfigProvider({ children }: { children: ReactNode }) {
  const config: ConfigContextType = {
    apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  }

  return (
    <ConfigContext.Provider value={config}>
      {children}
    </ConfigContext.Provider>
  )
}

export function useConfig() {
  const context = useContext(ConfigContext)
  if (context === undefined) {
    throw new Error('useConfig must be used within a ConfigProvider')
  }
  return context
}
