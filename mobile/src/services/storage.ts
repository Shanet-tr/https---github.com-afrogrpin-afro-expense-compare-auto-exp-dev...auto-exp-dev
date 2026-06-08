/**
 * SecureStorage — wraps react-native-keychain so JWT tokens are stored
 * in the OS keystore (Keychain on iOS, Keystore on Android) instead of
 * AsyncStorage which is unencrypted plain text.
 *
 * After installing: npm install react-native-keychain
 *   iOS  → cd ios && pod install
 *   Android → gradle sync (auto-linked via React Native 0.60+)
 */
import * as Keychain from 'react-native-keychain'
import AsyncStorage from '@react-native-async-storage/async-storage'

const SERVICE = 'com.expenseflow.auth'

interface Tokens {
  accessToken: string
  refreshToken?: string
}

export const SecureStorage = {
  /** Persist access + refresh tokens into the OS secure keystore. */
  setTokens: async (tokens: Tokens): Promise<void> => {
    await Keychain.setGenericPassword(
      'tokens',
      JSON.stringify(tokens),
      {
        service: SERVICE,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      },
    )
  },

  /** Retrieve the access token, or null if not found. */
  getAccessToken: async (): Promise<string | null> => {
    try {
      const creds = await Keychain.getGenericPassword({ service: SERVICE })
      if (!creds) return null
      const { accessToken } = JSON.parse(creds.password) as Tokens
      return accessToken ?? null
    } catch {
      return null
    }
  },

  /** Retrieve both tokens, or null if not stored. */
  getTokens: async (): Promise<Tokens | null> => {
    try {
      const creds = await Keychain.getGenericPassword({ service: SERVICE })
      if (!creds) return null
      return JSON.parse(creds.password) as Tokens
    } catch {
      return null
    }
  },

  /** Remove tokens from the secure keystore. */
  clearTokens: async (): Promise<void> => {
    await Keychain.resetGenericPassword({ service: SERVICE })
  },

  /** Remove everything (tokens + user profile from AsyncStorage). */
  clearAll: async (): Promise<void> => {
    await Promise.all([
      Keychain.resetGenericPassword({ service: SERVICE }),
      AsyncStorage.removeItem('user'),
    ])
  },
}
