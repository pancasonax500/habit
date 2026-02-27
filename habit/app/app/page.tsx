'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type ServerRow = { id: string; name: string; invite_code: string }

export default function HabitHome() {
  const supabase = createClient()
  const router = useRouter()

  const [servers, setServers] = useState<ServerRow[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')

  async function load() {
    const { data: userRes } = await supabase.auth.getUser()
    if (!userRes.user) {
      router.push('/auth/sign-in')
      return
    }

    const { data, error } = await supabase
      .from('servers')
      .select('id,name,invite_code')
      .order('created_at', { ascending: false })

    if (error) return alert(error.message)
    setServers((data ?? []) as ServerRow[])
  }

  useEffect(() => { load() }, []) // eslint-disable-line

  async function createServer() {
    const v = name.trim()
    if (!v) return
    setName('')
    const { data, error } = await supabase.rpc('create_server', { p_name: v })
    if (error) return alert(error.message)
    router.push(`/app/server/${data}`)
  }

  async function joinServer() {
    const v = code.trim()
    if (!v) return
    setCode('')
    const { data, error } = await supabase.rpc('join_server', { p_code: v })
    if (error) return alert(error.message)
    router.push(`/app/server/${data}`)
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">HABIT</h1>

      <div className="space-y-2">
        <div className="font-semibold">Create Server</div>
        <div className="flex gap-2">
          <input className="border px-3 py-2" value={name} onChange={e=>setName(e.target.value)} placeholder="Nama server..." />
          <button className="border px-3 py-2" onClick={createServer}>Create</button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-semibold">Join Server</div>
        <div className="flex gap-2">
          <input className="border px-3 py-2" value={code} onChange={e=>setCode(e.target.value)} placeholder="Invite code..." />
          <button className="border px-3 py-2" onClick={joinServer}>Join</button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-semibold">Server kamu</div>
        {servers.map(s => (
          <div key={s.id} className="border p-3 flex items-center justify-between">
            <div>
              <div className="font-medium">{s.name}</div>
              <div className="text-sm opacity-70">invite: {s.invite_code}</div>
            </div>
            <Link className="underline" href={`/app/server/${s.id}`}>Open</Link>
          </div>
        ))}
      </div>
    </div>
  )
}