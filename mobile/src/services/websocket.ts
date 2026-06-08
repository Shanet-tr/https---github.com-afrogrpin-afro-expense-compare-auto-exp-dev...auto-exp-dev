import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { SecureStorage } from './storage'

let stompClient: Client | null = null

export const connectWebSocket = async (
  onExpenseNew: (data: any) => void,
  onExpenseUpdate: (data: any) => void,
  onAdvanceUpdate: (data: any) => void,
  role: string
) => {
  const token = await SecureStorage.getAccessToken()

  stompClient = new Client({
    webSocketFactory: () => new SockJS('http://10.0.2.2:8082/ws'),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => {
      if (role === 'ADMIN') {
        stompClient!.subscribe('/topic/expenses/new', msg => onExpenseNew(JSON.parse(msg.body)))
        stompClient!.subscribe('/topic/expenses/updated', msg => onExpenseUpdate(JSON.parse(msg.body)))
      } else {
        stompClient!.subscribe('/user/queue/expense-update', msg => onExpenseUpdate(JSON.parse(msg.body)))
        stompClient!.subscribe('/user/queue/advance-update', msg => onAdvanceUpdate(JSON.parse(msg.body)))
      }
    },
  })

  stompClient.activate()
}

export const disconnectWebSocket = () => {
  stompClient?.deactivate()
  stompClient = null
}
