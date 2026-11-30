import './css/App.css'
import { Favorites } from './pages/Favorites'
import { Home } from './pages/Home'
import { AnimeDetail } from './pages/AnimeDetail'
import { NavBar } from './components/NavBar'
import { ShowProvider } from './contexts/ShowContext'
import { WatchedProvider } from './contexts/WatchedContext'
import { Watched } from './pages/Watched'
import { Routes, Route, useLocation } from 'react-router-dom'
import { useState } from 'react'

function App() {
  const [refreshKey, setRefreshKey] = useState<number>(0)
  const location = useLocation()

  const handleRefresh = () => {
    setRefreshKey((prevKey) => prevKey + 1)
  }

  return (
    <ShowProvider>
      <WatchedProvider>
        <NavBar onRefresh={handleRefresh} />
        <main className='main-content'>
          <Routes location={location} key={location.pathname}>
            <Route path='/' element={<Home key={refreshKey} />} />
            <Route path='/favorites' element={<Favorites />} />
            <Route path='/watched' element={<Watched />} />
            <Route path='/anime/:id' element={<AnimeDetail />} />
          </Routes>
        </main>
      </WatchedProvider>
    </ShowProvider>
  )
}

export default App
