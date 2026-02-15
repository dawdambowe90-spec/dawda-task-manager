import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import TaskItem from './components/TaskItem'
import './index.css'

const STORAGE_KEY = 'dawda_tasks'
const CATEGORIES = ['Personal', 'Work', 'Urgent', 'Other']

function App() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registered')
    },
    onNeedRefresh() {
      // FORCE AUTO UPDATE INSTEAD OF PROMPT
      if (confirm('A new version of Dawda Task is ready. Update now?')) {
        updateServiceWorker(true)
      }
    },
    onRegisterError(error) {
      console.log('SW registration error', error)
    },
  })

  const [tasks, setTasks] = useState(() => {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY)
      return savedTasks ? JSON.parse(savedTasks) : []
    } catch (error) {
      console.error('Failed to load tasks from localStorage', error)
      return []
    }
  })
  const [input, setInput] = useState('')
  const [newCategory, setNewCategory] = useState('Personal')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')
  const [statusMessage, setStatusMessage] = useState('')
  const [showConfirm, setShowConfirm] = useState(null) // Stores task ID to delete
  const [installPrompt, setInstallPrompt] = useState(null)

  useEffect(() => {
    const handler = (e) => {
      // Optional: console.log('PWA Install Prompt ready')
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch (error) {
      console.error('Failed to save tasks to localStorage', error)
    }
  }, [tasks])

  const handleInstall = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') setInstallPrompt(null)
  }

  const addTask = useCallback((e) => {
    e.preventDefault()
    if (!input.trim()) return

    const newTask = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      text: input,
      completed: false,
      category: newCategory
    }
    setTasks(prev => [...prev, newTask])
    setInput('')
    setStatusMessage(`Task added to ${newCategory}.`)
  }, [input, newCategory])

  const toggleTask = useCallback((id) => {
    setTasks(prev => prev.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ))
    setStatusMessage('Task status updated.')
  }, [])

  const confirmDelete = (id) => setShowConfirm(id)

  const executeDelete = () => {
    if (showConfirm) {
      setTasks(prev => prev.filter(task => task.id !== showConfirm))
      setStatusMessage('Task deleted.')
      setShowConfirm(null)
    }
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.text.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = activeFilter === 'All' || task.category === activeFilter
      return matchesSearch && matchesCategory
    })
  }, [tasks, searchQuery, activeFilter])

  return (
    <main className="dawda-container">
      <div className="sr-only" aria-live="polite">{statusMessage}</div>

      {showConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Delete Task?</h2>
            <p>Are you sure you want to delete this task? This action cannot be undone.</p>
            <div className="modal-actions">
              <button className="modal-btn cancel" onClick={() => setShowConfirm(null)}>Cancel</button>
              <button className="modal-btn confirm" onClick={executeDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {installPrompt && !window.matchMedia('(display-mode: standalone)').matches && (
        <div className="install-banner" onClick={handleInstall}>
          <span>📱 Install Dawda Task for Offline Use</span>
        </div>
      )}

      {needRefresh && (
        <div className="pwa-toast">
          <span>New update available!</span>
          <button onClick={() => updateServiceWorker(true)}>Refresh</button>
        </div>
      )}
      <header>
        <div className="brand-bar">
          <span className="branding">Dawda Pro</span>
        </div>
        <h1>Task Manager</h1>
      </header>

      <form className="input-group" onSubmit={addTask}>
        <div className="input-wrapper">
          <input
            type="text"
            id="task-input"
            placeholder="What needs to be done?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="New task description"
          />
          <select
            className="category-select"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            aria-label="Select task category"
          >
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="add-btn">Add</button>
      </form>

      <div className="filter-group">
        <input
          type="text"
          className="search-bar"
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search tasks"
        />
        <div className="category-filters">
          <button
            className={`filter-btn ${activeFilter === 'All' ? 'active' : ''}`}
            onClick={() => setActiveFilter('All')}
          >
            All
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`filter-btn ${activeFilter === cat ? 'active' : ''}`}
              onClick={() => setActiveFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <section className="task-list">
        {filteredTasks.length > 0 ? (
          filteredTasks.map(task => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={toggleTask}
              onDelete={confirmDelete}
            />
          ))
        ) : (
          <p className="empty-state">
            {searchQuery || activeFilter !== 'All'
              ? 'No tasks match your criteria.'
              : 'No tasks yet. Start by adding one above.'}
          </p>
        )}
      </section>

      <footer>
        Built by Dawda • 2026
      </footer>
    </main>
  )
}

export default App
