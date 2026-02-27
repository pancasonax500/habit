'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Msg = { id: string; user_id: string; content: string; created_at: string }

export default function ChannelChat() {
  const supabase = createClient()
  const router = useRouter()
  const { channelId } = useParams<{ serverId: string; channelId: string }>()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [channelName, setChannelName] = useState('')

  useEffect(() => {
    let alive = true

    ;(async () => {
      const { data: userRes } = await supabase.auth.getUser()
      if (!userRes.user) {
        router.push('/auth/sign-in')
        return
      }

      const ch = await supabase.from('channels').select('name').eq('id', channelId).single()
      if (!ch.error) setChannelName(ch.data.name)

      const { data } = await supabase
        .from('messages')
        .select('id,user_id,content,created_at')
        .eq('channel_id', channelId)
        .order('created_at', { ascending: true })

      if (alive) setMsgs((data ?? []) as Msg[])

      const realtime = supabase
        .channel(`messages:${channelId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${channelId}` },
          (payload) => setMsgs(prev => [...prev, payload.new as Msg])
        )
        .subscribe()

      return () => {
        alive = false
        supabase.removeChannel(realtime)
      }
    })()
  }, [channelId, router, supabase])

  async function send() {
    const v = text.trim()
    if (!v) return
    setText('')

    const { data: userRes } = await supabase.auth.getUser()
    const uid = userRes.user?.id
    if (!uid) return

    const { error } = await supabase.from('messages').insert({
      channel_id: channelId,
      user_id: uid,
      content: v,
    })
    if (error) alert(error.message)
  }

  return (
    <div className="p-6 space-y-4">
      <div className="text-xl font-bold">#{channelName}</div>

      <div className="border p-3 h-[360px] overflow-auto space-y-2">
        {msgs.map(m => (
          <div key={m.id}>
            <div className="text-xs opacity-60">{m.user_id}</div>
            <div>{m.content}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <input className="border px-3 py-2 flex-1"
          value={text}
          onChange={e=>setText(e.target.value)}
          placeholder="Ketik pesan..."
          onKeyDown={e => (e.key === 'Enter' ? send() : null)}
        />
        <button className="border px-3 py-2" onClick={send}>Send</button>
      </div>
    </div>
  )
}