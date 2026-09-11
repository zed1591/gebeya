import { supabase } from './supabase'
import type { SupportTicket } from '../types/database'

export type TicketStatus = 'open' | 'pending' | 'resolved' | 'closed'

export async function createTicket(subject: string, message: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('create_support_ticket', {
    p_subject: subject,
    p_message: message,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function listUserTickets(userId: string): Promise<SupportTicket[]> {
  const { data } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return (data ?? []) as SupportTicket[]
}

export async function listAllTickets(): Promise<SupportTicket[]> {
  const { data } = await supabase
    .from('support_tickets')
    .select('*, user:profiles(full_name, email)')
    .order('created_at', { ascending: false })
  return (data ?? []) as SupportTicket[]
}

export async function replyTicket(
  ticketId: string,
  reply: string,
  status: TicketStatus = 'resolved'
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('reply_support_ticket', {
    p_ticket_id: ticketId,
    p_reply: reply,
    p_status: status,
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
