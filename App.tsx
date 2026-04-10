import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
  Modal, Alert, StatusBar,
} from 'react-native'
import { StatusBar as ExpoStatusBar } from 'expo-status-bar'

// Default: Mac Mini server — change in Settings (⚙ icon) if needed
const DEFAULT_SERVER = 'http://10.0.0.39:8400'

interface Message { id: string; role: 'user' | 'assistant'; text: string; streaming?: boolean }

export default function App() {
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [urlDraft, setUrlDraft] = useState(DEFAULT_SERVER)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sessionReady, setSessionReady] = useState(false)
  const [status, setStatus] = useState('Connecting...')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<ScrollView>(null)

  useEffect(() => { createSession() }, [serverUrl])

  async function createSession() {
    setSessionReady(false)
    setMessages([])
    try {
      setStatus('Creating session...')
      const res = await fetch(`${serverUrl}/apps/web-chat/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ working_dir: '/Users/ken', description: 'Mobile chat' }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json() as { session_id: string }
      setStatus(`Ready · ${data.session_id.slice(0, 8)}`)
      setSessionReady(true)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setStatus(`Error: ${msg}`)
    }
  }

  async function send() {
    const text = input.trim()
    if (!text || !sessionReady || sending) return
    setInput('')
    setSending(true)

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text }
    const aiId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, userMsg, { id: aiId, role: 'assistant', text: '...', streaming: true }])
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80)

    try {
      const res = await fetch(`${serverUrl}/apps/web-chat/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`)
      const data = await res.json() as { response: string; session_connected: boolean }
      if (!data.session_connected) throw new Error('Session disconnected')

      const words = (data.response ?? '').match(/\S+\s*/g) ?? [data.response]
      let i = 0; let revealed = ''
      const tick = setInterval(() => {
        if (i >= words.length) {
          clearInterval(tick)
          setMessages(prev => prev.map(m => m.id === aiId ? { ...m, text: data.response, streaming: false } : m))
          setSending(false)
          setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80)
          return
        }
        revealed += words[i++]
        setMessages(prev => prev.map(m => m.id === aiId ? { ...m, text: revealed } : m))
      }, 18)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setMessages(prev => prev.map(m => m.id === aiId ? { ...m, text: `⚠ ${msg}`, streaming: false } : m))
      setSending(false)
    }
  }

  function saveSettings() {
    const url = urlDraft.trim().replace(/\/$/, '')
    setServerUrl(url)
    setSettingsOpen(false)
  }

  return (
    <View style={s.safe}>
      <ExpoStatusBar style="dark" />
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Text style={s.title}>Amplifier Chat</Text>
          <Text style={s.sub}>{status}</Text>
        </View>
        <TouchableOpacity style={s.gear} onPress={() => { setUrlDraft(serverUrl); setSettingsOpen(true) }}>
          <Text style={s.gearTxt}>⚙</Text>
        </TouchableOpacity>
      </View>

      {/* Settings modal */}
      <Modal visible={settingsOpen} transparent animationType="slide">
        <View style={s.overlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>Server URL</Text>
            <TextInput
              style={s.modalInput}
              value={urlDraft}
              onChangeText={setUrlDraft}
              placeholder="http://10.0.0.39:8400"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={s.modalHint}>
              Mac Mini (same WiFi): http://10.0.0.39:8400{'\n'}
              Emulator dev: http://localhost:8400
            </Text>
            <View style={s.modalBtns}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setSettingsOpen(false)}>
                <Text style={s.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={saveSettings}>
                <Text style={s.saveTxt}>Save & Reconnect</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Chat area */}
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
        <ScrollView ref={scrollRef} style={s.msgs} contentContainerStyle={s.msgsPad}>
          {messages.length === 0 && (
            <Text style={s.empty}>{sessionReady ? 'Send a message to start.' : 'Connecting to server…'}</Text>
          )}
          {messages.map(m => (
            <View key={m.id} style={[s.bubble, m.role === 'user' ? s.uBubble : s.aBubble]}>
              <Text style={m.role === 'user' ? s.uText : s.aText}>
                {m.text}{m.streaming ? '▌' : ''}
              </Text>
            </View>
          ))}
        </ScrollView>
        <View style={s.bar}>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="Message…"
            placeholderTextColor="#999"
            returnKeyType="send"
            onSubmitEditing={send}
            editable={sessionReady && !sending}
          />
          <TouchableOpacity
            style={[s.btn, (!sessionReady || !input.trim() || sending) && s.btnOff]}
            onPress={send}
            disabled={!sessionReady || !input.trim() || sending}
          >
            {sending ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.btnTxt}>↑</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 44

const s = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: '#fff', paddingTop: TOP_PAD },
  flex:       { flex: 1 },
  header:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#e5e5e5' },
  headerLeft: { flex: 1 },
  title:      { fontSize: 18, fontWeight: '700', color: '#111' },
  sub:        { fontSize: 12, color: '#888', marginTop: 2 },
  gear:       { padding: 8 },
  gearTxt:    { fontSize: 22 },
  msgs:       { flex: 1 },
  msgsPad:    { padding: 12 },
  empty:      { textAlign: 'center', color: '#bbb', marginTop: 48, fontSize: 14 },
  bubble:     { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, marginBottom: 6 },
  uBubble:    { alignSelf: 'flex-end', backgroundColor: '#0A84FF' },
  aBubble:    { alignSelf: 'flex-start', backgroundColor: '#f0f0f0' },
  uText:      { color: '#fff', fontSize: 15, lineHeight: 22 },
  aText:      { color: '#111', fontSize: 15, lineHeight: 22 },
  bar:        { flexDirection: 'row', alignItems: 'center', padding: 10, borderTopWidth: 1, borderTopColor: '#e5e5e5' },
  input:      { flex: 1, height: 40, backgroundColor: '#f5f5f5', borderRadius: 20, paddingHorizontal: 16, fontSize: 15, color: '#111', marginRight: 8 },
  btn:        { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0A84FF', alignItems: 'center', justifyContent: 'center' },
  btnOff:     { backgroundColor: '#ccc' },
  btnTxt:     { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 24 },
  // Settings modal
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modal:      { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '700', marginBottom: 12 },
  modalInput: { backgroundColor: '#f5f5f5', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#111', marginBottom: 8 },
  modalHint:  { fontSize: 12, color: '#888', marginBottom: 16, lineHeight: 18 },
  modalBtns:  { flexDirection: 'row', gap: 10 },
  cancelBtn:  { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  cancelTxt:  { fontSize: 15, color: '#555' },
  saveBtn:    { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#0A84FF', alignItems: 'center' },
  saveTxt:    { fontSize: 15, color: '#fff', fontWeight: '600' },
})
