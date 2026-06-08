import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

let stompClient: Client | null = null

export const connectWebSocket = (
  onExpenseNew: (data: any) => void,
  onExpenseUpdate: (data: any) => void,
  onAdvanceUpdate: (data: any) => void,
  userEmail: string,
  role: string
) => {
  const token = localStorage.getItem('accessToken')   // updated key

  stompClient = new Client({
    webSocketFactory: () => new SockJS('/ws'),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    // Suppress noisy connection errors in the browser console while
    // the backend is still booting — STOMP will retry automatically.
    onStompError: () => {},
    onWebSocketError: () => {},
    onDisconnect: () => {},
    onConnect: () => {
      if (role === 'ADMIN' || role === 'MANAGER') {
        stompClient!.subscribe('/topic/expenses/new',          msg => onExpenseNew(JSON.parse(msg.body)))
        stompClient!.subscribe('/topic/expenses/updated',      msg => onExpenseUpdate(JSON.parse(msg.body)))
        stompClient!.subscribe('/topic/advance-request/new',  msg => onAdvanceUpdate(JSON.parse(msg.body)))
        stompClient!.subscribe('/topic/advance-ack/new',       msg => onAdvanceUpdate(JSON.parse(msg.body)))
      } else {
        stompClient!.subscribe('/user/queue/expense-update', msg => onExpenseUpdate(JSON.parse(msg.body)))
        stompClient!.subscribe('/user/queue/advance-update', msg => onAdvanceUpdate(JSON.parse(msg.body)))
      }
    },
  })

  stompClient.activate()
  return stompClient
}

export const disconnectWebSocket = () => {
  stompClient?.deactivate()
  stompClient = null
}
