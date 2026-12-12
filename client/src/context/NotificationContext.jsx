import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api, { apiBaseUrl } from '../api/api.js'
import { useAuth } from './AuthContext.jsx'

const NotificationContext = createContext(null)

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const res = await api.get('/notifications')
      setNotifications(res.data.notifications || [])
      setUnreadCount(res.data.unread_count || 0)
    } catch (err) {
      console.error('Failed to fetch notifications', err)
    } finally {
      setLoading(false)
    }
  }, [user])

  const markAsRead = async (id) => {
    const wasUnread = notifications.some((n) => n.id === id && !n.is_read)
    try {
      await api.put(`/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      )
      if (wasUnread) setUnreadCount((count) => Math.max(0, count - 1))
    } catch (err) {
      console.error('Failed to mark notification as read', err)
    }
  }

  const markAsUnread = async (id) => {
    const wasRead = notifications.some((n) => n.id === id && n.is_read)
    try {
      await api.put(`/notifications/${id}/unread`)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: false } : n)))
      if (wasRead) setUnreadCount((count) => count + 1)
    } catch (err) {
      console.error('Failed to mark notification as unread', err)
    }
  }

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to mark all notifications as read', err)
    }
  }

  useEffect(() => {
    fetchNotifications()
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') fetchNotifications()
    }
    window.addEventListener('focus', refreshOnFocus)
    document.addEventListener('visibilitychange', refreshOnFocus)

    let stopped = false
    let controller
    const connect = async () => {
      let retryDelay = 1000
      while (!stopped) {
        const token = localStorage.getItem('token')
        if (!token) return
        controller = new AbortController()
        try {
          const response = await fetch(`${apiBaseUrl}/notifications/stream`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
            signal: controller.signal
          })
          if (!response.ok || !response.body) throw new Error(`Notification stream returned ${response.status}`)
          retryDelay = 1000
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          while (!stopped) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const events = buffer.split('\n\n')
            buffer = events.pop() || ''
            for (const event of events) {
              if (event.split('\n').some((line) => line === 'event: notification')) {
                void fetchNotifications()
              }
            }
          }
        } catch (error) {
          if (stopped || error.name === 'AbortError') break
        }
        if (!stopped) {
          await new Promise((resolve) => window.setTimeout(resolve, retryDelay))
          retryDelay = Math.min(retryDelay * 2, 30000)
        }
      }
    }
    void connect()
    return () => {
      stopped = true
      controller?.abort()
      window.removeEventListener('focus', refreshOnFocus)
      document.removeEventListener('visibilitychange', refreshOnFocus)
    }
  }, [fetchNotifications])

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, loading, fetchNotifications, markAsRead, markAsUnread, markAllAsRead }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => useContext(NotificationContext)
