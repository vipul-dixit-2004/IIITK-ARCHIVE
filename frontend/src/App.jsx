import './App.css'
import Directory from './pages/Directory.jsx'
import Document from './pages/Document.jsx'
import Upload from './pages/Upload.jsx'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/upload" element={<Upload />} />
        <Route path="/" element={<Directory />} />
        <Route path="/document/:objId" element={<Document />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
