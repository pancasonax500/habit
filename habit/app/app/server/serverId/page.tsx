'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type ChannelRow = { id: string; name: string; min_role: 'MEMBER'|'ADMIN' }

export default function ServerPage() {
  const supabase = createClient()
  const router = useRouter()
  const { serverId } = useParams<{ serverId: string }>()

  const [serverName, setServerName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [channels, setChannels] = useState<ChannelRow[]>([])
  const [channelName, setChannelName] = useState('')
  const [minRole, setMinRole] = useState<'MEMBER'|'ADMIN'>('MEMBER')

  async function load() {
    const { data: userRes } = await supabase.auth.getUser()
    if (!userRes.user) {
      router.push('/auth/sign-in')
      return
    }

    const s = await supabase.from('servers').select('name,invite_code').eq('id', serverId).single()
    if (s.error) return alert(s.error.message)
    setServerName(s.data.name)
    setInviteCode(s.data.invite_code)

    const c = await supabase.from('channels').select('id,name,min_role').eq('server_id', serverId).order('created_at', { ascending: true })
    if (c.error) return alert(c.error.message)
    setChannels((c.data ?? []) as ChannelRow[])
  }

  useEffect(() => { load() }, [serverId]) // eslint-disable-line

  async function createChannel() {
    const v = channelName.trim()
    if (!v) return
    setChannelName('')
    const { error } = await supabase.from('channels').insert({ server_id: serverId, name: v, min_role: minRole })
    if (error) return alert(error.message)
    await load()
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-xl font-bold">{serverName}</div>
        <div className="text-sm opacity-70">Invite code: {inviteCode}</div>
        <Link className="underline" href="/app">← Back</Link>
      </div>

      <div className="border p-4 space-y-3">
        <div className="font-semibold">Create Channel (ADMIN/OWNER saja)</div>
        <div className="flex gap-2">
          <input className="border px-3 py-2" value={channelName} onChange={e=>setChannelName(e.target.value)} placeholder="Nama channel..." />
          <select className="border px-3 py-2" value={minRole} onChange={e=>setMinRole(e.target.value as any)}>
            <option value="MEMBER">MEMBER (public)</option>
            <option value="ADMIN">ADMIN (private)</option>
          </select>
          <button className="border px-3 py-2" onClick={createChannel}>Create</button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-semibold">Channels</div>
        {channels.map(ch => (
          <Link key={ch.id} className="block border p-3"
            href={`/app/server/${serverId}/channel/${ch.id}`}>
            #{ch.name} <span className="text-sm opacity-60">({ch.min_role})</span>
          </Link>
        ))}
      </div>
    </div>
  )
}