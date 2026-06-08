import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, Image
} from 'react-native'
import { launchCamera, launchImageLibrary } from 'react-native-image-picker'
import { expenseApi } from '../services/api'

const CATEGORIES = ['TRAVEL', 'MEALS', 'ACCOMMODATION', 'OFFICE_SUPPLIES',
  'UTILITIES', 'ENTERTAINMENT', 'MEDICAL', 'TRAINING', 'EQUIPMENT', 'OTHER']

export default function NewExpenseScreen({ navigation }: any) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('OTHER')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [ocrLoading, setOcrLoading] = useState(false)

  const pickFromCamera = () => {
    launchCamera({ mediaType: 'photo', quality: 0.8 }, async (res) => {
      if (res.assets?.[0]) {
        const asset = res.assets[0]
        setInvoice(asset)
        await runOcr(asset)
      }
    })
  }

  const pickFromGallery = () => {
    launchImageLibrary({ mediaType: 'mixed' }, async (res) => {
      if (res.assets?.[0]) {
        const asset = res.assets[0]
        setInvoice(asset)
        await runOcr(asset)
      }
    })
  }

  const runOcr = async (asset: any) => {
    setOcrLoading(true)
    try {
      const res = await expenseApi.uploadInvoice(asset.uri, asset.fileName || 'invoice.jpg', asset.type || 'image/jpeg')
      const data = res.data
      if (data.vendorName && !title) setTitle(data.vendorName)
      if (data.amount && !amount) setAmount(String(data.amount))
      if (data.expenseDate) setDate(data.expenseDate)
      Alert.alert('OCR Complete', 'Invoice data extracted. Please verify the details.')
    } catch {
      Alert.alert('OCR Note', 'Could not auto-extract data. Please fill in manually.')
    } finally {
      setOcrLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!title || !amount || !date) {
      Alert.alert('Validation', 'Title, amount, and date are required.')
      return
    }
    setLoading(true)
    try {
      const data = { title, amount: parseFloat(amount), category, description, expenseDate: date }
      if (invoice) {
        await expenseApi.uploadInvoice(invoice.uri, invoice.fileName || 'invoice.jpg', invoice.type || 'image/jpeg', data)
      } else {
        await expenseApi.create(data)
      }
      Alert.alert('Success', 'Expense submitted!')
      navigation.goBack()
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>New Expense</Text>

      {/* Invoice upload buttons */}
      <View style={styles.row}>
        <TouchableOpacity style={[styles.uploadBtn, { marginRight: 8 }]} onPress={pickFromCamera}>
          <Text style={styles.uploadBtnText}>📷 Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.uploadBtn} onPress={pickFromGallery}>
          <Text style={styles.uploadBtnText}>📁 Gallery</Text>
        </TouchableOpacity>
      </View>

      {invoice && (
        <View style={styles.previewBox}>
          {invoice.type?.startsWith('image') && (
            <Image source={{ uri: invoice.uri }} style={styles.preview} />
          )}
          <Text style={styles.fileName}>{invoice.fileName}</Text>
          {ocrLoading && <Text style={styles.ocrText}>Extracting data...</Text>}
        </View>
      )}

      <Text style={styles.label}>Title *</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Taxi to office" />

      <Text style={styles.label}>Amount (₹) *</Text>
      <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />

      <Text style={styles.label}>Date *</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" />

      <Text style={styles.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        {CATEGORIES.map(c => (
          <TouchableOpacity key={c} onPress={() => setCategory(c)}
            style={[styles.chip, category === c && styles.chipActive]}>
            <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
              {c.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.label}>Description</Text>
      <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
        value={description} onChangeText={setDescription} multiline placeholder="Optional notes..." />

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit Expense</Text>}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  heading: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 16 },
  row: { flexDirection: 'row', marginBottom: 16 },
  uploadBtn: { flex: 1, backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 10, padding: 12, alignItems: 'center' },
  uploadBtnText: { color: '#2563eb', fontWeight: '600' },
  previewBox: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 16, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  preview: { width: '100%', height: 180, borderRadius: 8, marginBottom: 8, resizeMode: 'cover' },
  fileName: { fontSize: 12, color: '#6b7280' },
  ocrText: { fontSize: 12, color: '#2563eb', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 14, fontSize: 15, color: '#111827', backgroundColor: '#fff' },
  chip: { marginRight: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { fontSize: 12, color: '#6b7280' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  submitBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 8, marginBottom: 32 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
})
