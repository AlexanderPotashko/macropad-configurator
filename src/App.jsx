import { useState } from 'react'
import MainLayout from './components/MainLayout'

function App() {
  // Для демонстрации пропускаем проверку устройства
  const [deviceStatus] = useState({ connected: true, profile_name: 'Wark' })
  const [devicePath] = useState('CIRCUITPY')

  return <MainLayout devicePath={devicePath} deviceStatus={deviceStatus} onDisconnect={() => {}} />
}

export default App
